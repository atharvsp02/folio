import assert from 'node:assert/strict';
import test from 'node:test';
import {FolioExperienceReferenceSchema,prepareFolioExperienceArtifact,verifyFolioExperienceArtifact} from '../src/experience.js';
import {InstalledExperienceSchema} from '../src/installed-authoring.js';
import {FolioExperienceCapabilitySchema,FolioImplementedExperienceCapabilitySchema,negotiateFolioExperienceCapabilities} from '../src/experience-capabilities.js';

test('every implemented capability can be installed and negotiated together, including seed and mirror',async()=>{
 const capabilities=[...FolioImplementedExperienceCapabilitySchema.options];
 assert.ok(capabilities.length>12);
 assert.ok(capabilities.includes('record_form_seed.v1')&&capabilities.includes('record_mirror.v1'));
 const bundle={schema_version:'folio.experience_bundle.v1',worker_source:'self.onmessage=()=>{};',entry_view:'main',resource_keys:[],action_keys:[]};
 const artifact=await prepareFolioExperienceArtifact('experiences/main.json',bundle);
 const reference={artifact_path:artifact.path,artifact_digest:artifact.digest,bridge_version:'folio.experience_bridge.v1',renderer_version:'folio.trusted_renderer.v2',capabilities};
 assert.deepEqual(await verifyFolioExperienceArtifact(reference,artifact),bundle);
 assert.ok(InstalledExperienceSchema.safeParse({...reference,key:'main',label:'Workspace'}).success);
 const versions={schema_version:'folio.experience_capabilities.v1',view_version:'folio.experience_view.v2'};
 assert.deepEqual(negotiateFolioExperienceCapabilities({...versions,required:capabilities,optional:[]},{...versions,capabilities:[...FolioExperienceCapabilitySchema.options]}).capabilities,capabilities);
 for(const denied of [[...capabilities,capabilities[0]],['unknown.v1'],['resource_refresh.v1']]){
  assert.equal(FolioExperienceReferenceSchema.safeParse({...reference,capabilities:denied}).success,false);
 }
 assert.equal(FolioExperienceReferenceSchema.safeParse({...reference,renderer_version:'folio.trusted_renderer.v1'}).success,false);
 for(const denied of [[...capabilities,capabilities[0]],['unknown.v1']]){
  assert.throws(()=>negotiateFolioExperienceCapabilities({...versions,required:denied,optional:[]},{...versions,capabilities}));
 }
});
