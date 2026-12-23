import Foundation
import CoreAudio
import Accelerate
import Network

// 2048-sample Hann window, stereo power, 512-sample hop.
final class Spectrum {
    let n = 2048
    let fft = vDSP.FFT(log2n: 11, radix: .radix2, ofType: DSPSplitComplex.self)!
    let window = vDSP.window(ofType: Float.self, usingSequence: .hanningDenormalized, count: 2048, isHalfWindow: false)
    var left = [Float](repeating:0,count:2048), right = [Float](repeating:0,count:2048)
    var pos = 0
    func power(_ samples:[Float]) -> [Float] {
        let a = vDSP.multiply(samples,window)
        var r = [Float](repeating:0,count:n/2), i = r, p = r
        r.withUnsafeMutableBufferPointer { re in
            i.withUnsafeMutableBufferPointer { im in
                var z = DSPSplitComplex(realp:re.baseAddress!,imagp:im.baseAddress!)
                a.withUnsafeBytes { vDSP_ctoz($0.bindMemory(to:DSPComplex.self).baseAddress!,2,&z,1,1024) }
                fft.forward(input:z,output:&z)
                z.imagp[0] = 0
                vDSP_zvmags(&z,1,&p,1,1024)
            }
        }
        return p
    }
    func frame(_ rate:Double) -> Data {
        let p = vDSP.add(power(left),power(right))
        var bands = [UInt8](repeating:0,count:64)
        for k in 1..<1024 {
            let f = rate * Double(k) / Double(n)
            if f > 18000 {break}
            let band = max(0,min(63,Int(64*log(1+f/250)/log(73.0))))
            let db = 10*log10(max(Float(1e-12),p[k]/(2*1024*1024)))
            bands[band] = max(bands[band],UInt8(clamping:Int((db+80)*255/80)))
        }
        return Data(bands)
    }
    // Display a triggered trace from one channel. Avoid phase cancellation in stereo.
    func trace() -> Data {
        let x = vDSP.maximumMagnitude(left) >= vDSP.maximumMagnitude(right) ? left : right
        // Pick the strongest rising zero crossing preceding the most recent 1280 samples.
        var start = 768, slope:Float = 0
        for j in 1...768 where x[j-1] <= 0 && x[j] > 0 && x[j]-x[j-1] > slope {
            start = j
            slope = x[j]-x[j-1]
        }
        var points = [UInt8](repeating:128,count:160)
        for i in 0..<160 {
            let offset = start + 8*i
            var sum:Float = 0
            for j in offset..<(offset+8) { sum += x[j] }
            points[i] = UInt8(clamping:128 + Int((sum * (127.0/8)).rounded()))
        }
        return Data(points)
    }
    func feed(_ l:Float,_ r:Float,rate:Double,wave:Bool=false,emit:(Data)->Void) {
        left[pos]=l;right[pos]=r;pos+=1
        if pos==n {
            emit(wave ? trace() : frame(rate))
            left.removeFirst(512);right.removeFirst(512)
            left += repeatElement(0,count:512);right += repeatElement(0,count:512);pos-=512
        }
    }
}

let system = AudioObjectID(kAudioObjectSystemObject)
func read<T>(_ id:AudioObjectID,_ selector:AudioObjectPropertySelector,_ initial:T)->T {
    var address = AudioObjectPropertyAddress(mSelector:selector,mScope:kAudioObjectPropertyScopeGlobal,mElement:0)
    var value = initial, size = UInt32(MemoryLayout<T>.size)
    _ = withUnsafeMutablePointer(to:&value){ AudioObjectGetPropertyData(id,&address,0,nil,&size,$0) }
    return value
}
func spotify() -> [AudioObjectID] {
    var address = AudioObjectPropertyAddress(mSelector:kAudioHardwarePropertyProcessObjectList,mScope:kAudioObjectPropertyScopeGlobal,mElement:0)
    var size:UInt32=0
    guard AudioObjectGetPropertyDataSize(system,&address,0,nil,&size)==0 else{return []}
    var ids = [AudioObjectID](repeating:0,count:Int(size)/4)
    guard AudioObjectGetPropertyData(system,&address,0,nil,&size,&ids)==0 else{return []}
    return ids.filter {
        let pid = read($0,kAudioProcessPropertyPID,pid_t(0))
        var path = [CChar](repeating:0,count:4096)
        guard proc_pidpath(pid,&path,4096)>0 else{return false}
        return String(cString:path).hasPrefix("/Applications/Spotify.app/Contents/")
    }
}
let queue = DispatchQueue(label:"Afterhours.analysis")
final class Tap {
    var tap:AudioObjectID=0, device:AudioObjectID=0
    var io:AudioDeviceIOProcID?
    let meter = Spectrum()
    func start(_ stream:NWConnection, wave:Bool) -> Bool {
        let ids = spotify()
        guard !ids.isEmpty else{return false}
        let desc = CATapDescription(stereoMixdownOfProcesses:ids)
        desc.isPrivate=true
        guard AudioHardwareCreateProcessTap(desc,&tap)==0 else{return false}
        let fmt = read(tap,kAudioTapPropertyFormat,AudioStreamBasicDescription())
        guard fmt.mSampleRate>0,fmt.mBitsPerChannel==32,fmt.mFormatFlags & kAudioFormatFlagIsFloat != 0 else{return false}
        let cfg:[String:Any] = [kAudioAggregateDeviceNameKey:"Afterhours",kAudioAggregateDeviceUIDKey:UUID().uuidString,kAudioAggregateDeviceIsPrivateKey:true,kAudioAggregateDeviceTapAutoStartKey:true,kAudioAggregateDeviceTapListKey:[[kAudioSubTapUIDKey:desc.uuid.uuidString,kAudioSubTapDriftCompensationKey:true]]]
        guard AudioHardwareCreateAggregateDevice(cfg as CFDictionary,&device)==0 else{return false}
        let meter = self.meter
        guard AudioDeviceCreateIOProcIDWithBlock(&io,device,queue,{ _,input,_,_,_ in
            let b = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating:input))
            guard b.count>0,let a=b[0].mData?.assumingMemoryBound(to:Float.self) else{return}
            let stride = max(1,Int(b[0].mNumberChannels))
            let other = b.count>1 ? b[1].mData?.assumingMemoryBound(to:Float.self) : nil
            for j in 0..<Int(b[0].mDataByteSize)/4/stride {
                meter.feed(a[j*stride],other?[j] ?? a[j*stride+stride-1],rate:fmt.mSampleRate,wave:wave){ data in
                    let context = NWConnection.ContentContext(identifier:"fft",metadata:[NWProtocolWebSocket.Metadata(opcode:.binary)])
                    stream.send(content:data,contentContext:context,isComplete:true,completion:.idempotent)
                }
            }
        })==0 else{return false}
        return AudioDeviceStart(device,io)==0
    }
    deinit {
        if let io { AudioDeviceStop(device,io);AudioDeviceDestroyIOProcID(device,io) }
        if device != 0 {AudioHardwareDestroyAggregateDevice(device)}
        if tap != 0 {AudioHardwareDestroyProcessTap(tap)}
    }
}
if CommandLine.arguments.last=="--test" {
    for hz in [0,94,1000,8000] {
        let m=Spectrum()
        for j in 0..<2048 {
            let v=Float(sin(Double(j)*2*Double.pi*Double(hz)/48000))
            m.feed(v,-v,rate:48000){ frame in
                let peak=frame.firstIndex(of:frame.max()!)!
                print(hz,peak,frame.max()!)
                precondition(hz==0 ? frame.max()==0 : abs(peak-Int(64*log(1+Double(hz)/250)/log(73.0)))<=1 && frame.max()!>245)
            }
        }
    }
    for hz in [0,440] {
        let m = Spectrum()
        for j in 0..<2048 {
            let v = Float(sin(Double(j)*2*Double.pi*Double(hz)/48000))
            m.feed(0,v,rate:48000,wave:true){ trace in
                let cycles = (1..<trace.count).filter { trace[$0-1] <= 128 && trace[$0] > 128 }.count
                print("trace",hz,cycles)
                precondition(trace.count==160)
                precondition(hz==0 ? trace.allSatisfy{$0==128} : (11...12).contains(cycles))
            }
        }
    }
    exit(0)
}
let token = CommandLine.arguments[1]
let params = NWParameters.tcp
params.requiredLocalEndpoint = .hostPort(host:"127.0.0.1",port:48726)
let ws=NWProtocolWebSocket.Options()
ws.autoReplyPing=true
params.defaultProtocolStack.applicationProtocols.insert(ws,at:0)
let listener = try NWListener(using:params)
listener.newConnectionHandler = { c in
    var session:Tap?
    c.stateUpdateHandler = { state in
        switch state {
        case .ready:
            c.receiveMessage { data,_,_,_ in
                let wave = data==Data((token+":wave").utf8)
                guard wave || data==Data(token.utf8) else{c.cancel();return}
                let t=Tap()
                guard t.start(c,wave:wave) else{c.cancel();return}
                session=t
                c.receiveMessage { _,_,_,_ in c.cancel() }
            }
        case .failed, .cancelled: if session != nil { session=nil };c.stateUpdateHandler=nil;c.cancel()
        default:break
        }
    }
    c.start(queue:.main)
}
listener.start(queue:.main)
dispatchMain()
