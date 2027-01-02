/* Bounded, local-only rendering diagnostics. Nothing is uploaded. */
(() => {
  'use strict';
  if(window.ShockwaveDiagnostics)return;
  const entries=[],devices=[];
  function record(kind,message){entries.push({time:Math.round(performance.now()),kind,message:String(message).slice(0,1800)});if(entries.length>180)entries.shift();}
  const stringify=value=>{try{return typeof value==='string'?value:JSON.stringify(value);}catch{return String(value);}};
  for(const kind of ['log','warn','error']){
    const original=console[kind];
    console[kind]=function(...args){original.apply(console,args);const message=args.map(stringify).join(' ');if(kind!=='log'||/webgpu|shader|skeletal|skin|bone|device.profile|WEB_THREADS|WEB_TIER|UE_RUN CONFIG|error|warning/i.test(message))record(kind,message);};
  }
  window.addEventListener('error',e=>record('javascript',e.message));
  window.addEventListener('unhandledrejection',e=>record('promise',e.reason?.message||e.reason));
  try{
    if(typeof GPUAdapter!=='undefined'){
      const request=GPUAdapter.prototype.requestDevice;
      GPUAdapter.prototype.requestDevice=function(...args){
        let info,features=[];try{info=this.info;features=Array.from(this.features||[]);}catch(e){record('diagnostic-info',e.message);}
        return request.apply(this,args).then(device=>{
          try{
          if(devices.length<4)devices.push({vendor:info?.vendor,architecture:info?.architecture,device:info?.device,description:info?.description,features,limits:{storageBuffers:device.limits.maxStorageBuffersPerShaderStage,uniformBufferSize:device.limits.maxUniformBufferBindingSize,storageBufferSize:device.limits.maxStorageBufferBindingSize}});
          device.addEventListener('uncapturederror',e=>record('webgpu-validation',e.error?.message||e.error));
          device.lost.then(info=>record('webgpu-device-lost',info.reason+': '+info.message));
          }catch(e){record('diagnostic-device',e.message);}
          return device;
        });
      };
    }
  }catch(e){record('diagnostic-hook',e.message);}
  function read(){const canvas=document.getElementById('canvas'),r=canvas?.getBoundingClientRect();return {schema:1,userAgent:navigator.userAgent,touchPoints:navigator.maxTouchPoints,isolation:crossOriginIsolated,path:location.pathname,touchVersion:window.ShockwaveTouch?.version,mode:window.ShockwaveTouch?.mode,nativeUI:window.ShockwaveNativeUI||null,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio,visibleWidth:visualViewport?.width,visibleHeight:visualViewport?.height},canvas:canvas?{width:canvas.width,height:canvas.height,cssWidth:r.width,cssHeight:r.height,scale:window.Module?.canvasScale}:null,devices:devices.slice(),entries:entries.slice()};}
  function save(){const url=URL.createObjectURL(new Blob([JSON.stringify(read(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='shockwave-render-diagnostics.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  window.ShockwaveDiagnostics=Object.freeze({read,save});
})();
