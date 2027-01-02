/* Bounded, local-only rendering diagnostics. Nothing is uploaded. */
(() => {
  'use strict';
  if(window.ShockwaveDiagnostics)return;
  // Run before the engine/prewarm scripts read their URL switches. Keep an
  // explicitly selected test in this tab through the loader's isolation reload.
  const testKey='shockwave-character-test-v1',testURL=new URL(location.href);
  let storedTest=false;
  try{storedTest=sessionStorage.getItem(testKey)==='1';}catch{}
  const selected=testURL.searchParams.get('meshcompat');
  const testActive=selected==='1'||(selected!=='0'&&storedTest);
  try{if(testActive)sessionStorage.setItem(testKey,'1');else sessionStorage.removeItem(testKey);}catch{}
  const testFlags={meshcompat:'1',prewarm:'0',freshmodules:'0',meshdiag:'1'};
  if(testActive){
    for(const [key,value] of Object.entries(testFlags))testURL.searchParams.set(key,value);
    if(testURL.href!==location.href)history.replaceState(history.state,'',testURL.href);
  }
  function selectTest(active){
    try{if(active)sessionStorage.setItem(testKey,'1');else sessionStorage.removeItem(testKey);}catch{}
    const url=new URL(location.href);
    for(const key of [...Object.keys(testFlags),'meshcap'])url.searchParams.delete(key);
    // Explicit zero also exits a persisted test if storage is unavailable.
    url.searchParams.set('meshcompat',active?'1':'0');
    location.assign(url.href);
  }
  window.ShockwaveRenderTest=Object.freeze({active:testActive,start:()=>selectTest(true),stop:()=>selectTest(false)});
  const entries=[],devices=[];
  const detailed=new URLSearchParams(location.search).get('meshdiag')==='1';
  const stats={shaderModules:0,renderPipelines:0,computePipelines:0,draws:0,skeletalCandidateDraws:0,skeletalCandidatePipelines:0,gpuSkinDraws:0,fractureDraws:0,scopedErrors:0,compilationErrors:0};
  const shaderKinds=new WeakMap(),pipelineKinds=new WeakMap(),passKinds=new WeakMap();
  function record(kind,message){entries.push({time:Math.round(performance.now()),kind,message:String(message).slice(0,1800)});if(entries.length>180)entries.shift();}
  const stringify=value=>{try{return typeof value==='string'?value:JSON.stringify(value);}catch{return String(value);}};
  for(const kind of ['log','warn','error']){
    const original=console[kind];
    console[kind]=function(...args){original.apply(console,args);const message=args.map(stringify).join(' ');if(kind!=='log'||/webgpu|shader|skeletal|skin|bone|device.profile|WEB_THREADS|WEB_TIER|UE_RUN CONFIG|error|warning/i.test(message))record(kind,message);};
  }
  window.addEventListener('error',e=>record('javascript',e.message));
  window.addEventListener('unhandledrejection',e=>record('promise',e.reason?.message||e.reason));
  try{
    if(typeof GPUDevice!=='undefined'){
      const proto=GPUDevice.prototype,pop=proto.popErrorScope;
      if(pop)proto.popErrorScope=function(...args){return pop.apply(this,args).then(error=>{if(error){stats.scopedErrors++;record('webgpu-scoped-error',error.message||error);}return error;});};
      if(detailed){
        const create=proto.createShaderModule;
        proto.createShaderModule=function(desc){const module=create.call(this,desc);stats.shaderModules++;const code=desc?.code||'';shaderKinds.set(module,{skeletal:/BoneMatrices|Skinning|GPUSkin|BoneTransform|BoneBuffer|ReferenceToLocal/i.test(code),gpuSkin:/GPUSkinVF/.test(code),fracture:/GCBoneLooseParameters|GeometryCollectionVF/.test(code)});return module;};
        for(const name of ['createRenderPipeline','createRenderPipelineAsync','createComputePipeline','createComputePipelineAsync']){
          const createPipeline=proto[name];if(!createPipeline)continue;
          proto[name]=function(desc){
            const render=name.includes('Render'),kind=shaderKinds.get(render?desc?.vertex?.module:desc?.compute?.module)||{};
            if(render)stats.renderPipelines++;else stats.computePipelines++;
            if(kind.skeletal)stats.skeletalCandidatePipelines++;
            const remember=pipeline=>{pipelineKinds.set(pipeline,kind);return pipeline;};
            try{const pipeline=createPipeline.call(this,desc);return name.endsWith('Async')?pipeline.then(remember,error=>{record('webgpu-pipeline-error',error.message||error);throw error;}):remember(pipeline);}
            catch(error){record('webgpu-pipeline-error',error.message||error);throw error;}
          };
        }
        if(typeof GPURenderPassEncoder!=='undefined'){
          const pass=GPURenderPassEncoder.prototype,set=pass.setPipeline;
          pass.setPipeline=function(pipeline){passKinds.set(this,pipelineKinds.get(pipeline)||{});return set.call(this,pipeline);};
          for(const name of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect']){
            const draw=pass[name];if(!draw)continue;
            pass[name]=function(...args){stats.draws++;const kind=passKinds.get(this);if(kind?.skeletal)stats.skeletalCandidateDraws++;if(kind?.gpuSkin)stats.gpuSkinDraws++;if(kind?.fracture)stats.fractureDraws++;return draw.apply(this,args);};
          }
        }
      }
    }
    if(typeof GPUShaderModule!=='undefined'){
      const get=GPUShaderModule.prototype.getCompilationInfo;
      if(get)GPUShaderModule.prototype.getCompilationInfo=function(...args){return get.apply(this,args).then(info=>{for(const message of info.messages||[])if(message.type==='error'){stats.compilationErrors++;record('wgsl-compilation-error',message.message);}return info;});};
    }
  }catch(error){record('diagnostic-scopes',error.message);}
  try{
    if(typeof GPUAdapter!=='undefined'){
      const request=GPUAdapter.prototype.requestDevice;
      GPUAdapter.prototype.requestDevice=function(...args){
        let info,features=[];try{info=this.info;features=Array.from(this.features||[]);}catch(e){record('diagnostic-info',e.message);}
        return request.apply(this,args).then(device=>{
          try{
          if(devices.length<4)devices.push({vendor:info?.vendor,architecture:info?.architecture,device:info?.device,description:info?.description,adapterFeatures:features,deviceFeatures:Array.from(device.features||[]),requestedStorageBuffers:args[0]?.requiredLimits?.maxStorageBuffersPerShaderStage,limits:{storageBuffers:device.limits.maxStorageBuffersPerShaderStage,uniformBufferSize:device.limits.maxUniformBufferBindingSize,storageBufferSize:device.limits.maxStorageBufferBindingSize}});
          device.addEventListener('uncapturederror',e=>record('webgpu-validation',e.error?.message||e.error));
          device.lost.then(info=>record('webgpu-device-lost',info.reason+': '+info.message));
          }catch(e){record('diagnostic-device',e.message);}
          return device;
        });
      };
    }
  }catch(e){record('diagnostic-hook',e.message);}
  function read(){const canvas=document.getElementById('canvas'),r=canvas?.getBoundingClientRect();const counts={...stats};if(!detailed)for(const key of ['shaderModules','renderPipelines','computePipelines','draws','skeletalCandidateDraws','skeletalCandidatePipelines','gpuSkinDraws','fractureDraws'])counts[key]=null;return {schema:4,userAgent:navigator.userAgent,touchPoints:navigator.maxTouchPoints,isolation:crossOriginIsolated,path:location.pathname,touchVersion:window.ShockwaveTouch?.version,mode:window.ShockwaveTouch?.mode,compatibility:window.ShockwaveTouch?.compatibility,testSettings:{active:testActive,prewarm:new URLSearchParams(location.search).get('prewarm'),freshmodules:new URLSearchParams(location.search).get('freshmodules'),meshdiag:new URLSearchParams(location.search).get('meshdiag')},nativeUI:window.ShockwaveNativeUI||null,nativeMeshes:window.ShockwaveMeshStatus||null,drawClassification:"gpuSkinDraws counts GPUSkinVF shaders; CPU-skinned characters use local vertex factories and are excluded. Fracture draws are reported separately.",viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio,visibleWidth:visualViewport?.width,visibleHeight:visualViewport?.height},canvas:canvas?{width:canvas.width,height:canvas.height,cssWidth:r.width,cssHeight:r.height,scale:window.Module?.canvasScale}:null,devices:devices.slice(),detailed,stats:counts,freshModules:window.ueFreshModules||null,entries:entries.slice()};}
  function save(){const url=URL.createObjectURL(new Blob([JSON.stringify(read(),null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='shockwave-render-diagnostics.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  window.ShockwaveDiagnostics=Object.freeze({read,save});
})();
