import { describe,expect,it } from "vitest"
import { bodyMonitoring } from "./body-monitoring"
import { ingestPersonalTelemetry, type PersonalDeviceEvent } from "./personal-telemetry"
import { emptyWorkspaceState,reducer,readDemoState } from "./store"
import { USERS } from "./config"
import type { AppState,Action } from "./store-state"
const date="2026-11-06", now=Date.parse(`${date}T12:00:00+07:00`)
const hse=USERS[0],clinic=USERS.find(row=>row.role==="KLINIK")!
const run=(s:AppState,...actions:Action[])=>actions.reduce(reducer,s)
function state(){let s=emptyWorkspaceState(date);for(const [kode,reguKode] of [["W01","COR"],["W02","BEK"]])s=reducer(s,{type:"SIMPAN_PEKERJA",input:{kode,nama:kode,reguKode,tanggalMulai:date,tugasKode:"PEMERIKSAAN",zonaKode:"GUDANG",apd:"Standard"}});return reducer(s,{type:"BUAT_SHIFT",tanggal:date,nama:"Shift QA",workerCodes:["W01","W02"]})}
const coverage:PersonalDeviceEvent={id:"water-coverage",type:"WATER_COVERAGE",pekerjaKode:"W01",deviceId:"WATER-01",observedAt:`${date}T11:59:00+07:00`,coverageFrom:`${date}T08:00:00+07:00`,online:true,origin:"REPLAY"}
const visit:PersonalDeviceEvent={id:"water-visit",type:"WATER_VISIT",pekerjaKode:"W01",deviceId:"WATER-01",observedAt:`${date}T11:00:00+07:00`,origin:"REPLAY"}
const band:PersonalDeviceEvent={id:"band-01:1",type:"BAND_READING",pekerjaKode:"W01",deviceId:"BAND-01",observedAt:`${date}T11:59:00+07:00`,heartRate:110,skinTemperature:34.4,quality:"VALID",origin:"REPLAY"}
const signal=(s:AppState,key:string,user=hse,code="W01")=>bodyMonitoring(s,user,code,date,now)!.signals.find(row=>row.key===key)!
function bandState(){const s=state();s.management!.clinic={consents:[{pekerjaKode:"W01",jenis:"BAND",aktif:true,waktu:`${date}T07:00:00+07:00`,oleh:clinic.id}],profiles:[],followups:[]};s.management!.shifts[0].bands=[{id:"a1",bandId:"BAND-01",pekerjaKode:"W01",ditugaskanPada:`${date}T07:00:00+07:00`,dipakaiPada:`${date}T08:00:00+07:00`,oleh:hse.id}];return s}
describe("worker-specific body monitoring",()=>{
 it("keeps absent signals unknown and denies unauthorized viewers",()=>{const s=state();expect(signal(s,"hydration").tone).toBe("unknown");expect(signal(s,"band").tone).toBe("unknown");expect(signal(s,"kidneys").value).toBe("Kidney function not assessed");expect(bodyMonitoring(s,USERS[1],"W01",date,now)).toBeNull();expect(bodyMonitoring(s,USERS[3],"W01",date,now)).toBeNull()})
 it("marks an overdue visit only with fresh online coverage for that worker",()=>{const s=ingestPersonalTelemetry(state(),[coverage,visit],now);expect(s.notice?.tipe).toBe("ok");expect(signal(s,"hydration")).toMatchObject({tone:"attention",value:"60 min since drink visit"});expect(signal(s,"hydration").explanation).toContain("not a water volume measurement or dehydration diagnosis");expect(signal(s,"hydration",hse,"W02").tone).toBe("unknown");expect(signal(s,"kidneys").value).toBe("Risk factors need review")})
 it("does not turn stale or offline coverage into a dehydration warning",()=>{for(const change of [{online:false},{observedAt:`${date}T11:00:00+07:00`}]){const s=ingestPersonalTelemetry(state(),[{...coverage,...change},visit],now);expect(signal(s,"hydration").tone).toBe("unknown")}})
 it("shows raw band values only to Clinic with active consent and fresh valid assignment",()=>{const s=ingestPersonalTelemetry(bandState(),[band],now);expect(signal(s,"band",clinic).value).toContain("110 bpm");expect(signal(s,"band",hse).value).toBe("Band reading recorded");expect(JSON.stringify(bodyMonitoring(s,hse,"W01",date,now))).not.toContain("34.4");s.management!.clinic!.consents[0].aktif=false;expect(signal(s,"band",clinic).tone).toBe("unknown");expect(signal(s,"band",clinic).value).not.toContain("110");s.management!.clinic!.consents[0].aktif=true;expect(bodyMonitoring(s,clinic,"W01",date,now+10*60000)!.signals.find(row=>row.key==="band")!.tone).toBe("unknown")})
 it("rejects invalid, future, wrong-worker and unassigned Band readings without partial writes",()=>{for(const event of [{...visit,id:" "},{...visit,deviceId:" "},{...coverage,coverageFrom:"invalid-date"},{...band,heartRate:999},{...visit,pekerjaKode:"unknown"},{...visit,observedAt:`${date}T15:00:00+07:00`},band]){const s=ingestPersonalTelemetry(state(),[coverage,event],now);expect(s.notice?.tipe).toBe("error");expect(s.management!.shifts[0].personalTelemetry).toBeUndefined()}})
 it("deduplicates identical retries and preserves history on conflicting IDs or closed shifts",()=>{let s=ingestPersonalTelemetry(state(),[coverage,visit],now);s=ingestPersonalTelemetry(s,[coverage,visit],now);expect(s.management!.shifts[0].personalTelemetry).toHaveLength(2);const stored=JSON.stringify(s.management!.shifts[0]);const changed=ingestPersonalTelemetry(s,[{...visit,observedAt:`${date}T11:01:00+07:00`}],now);expect(changed.notice?.tipe).toBe("error");expect(JSON.stringify(changed.management!.shifts[0])).toBe(stored);s.management!.shifts[0].status="CLOSED";const closed=JSON.stringify(s.management!.shifts[0]);expect(ingestPersonalTelemetry(s,[coverage],now).notice?.tipe).toBe("error");expect(JSON.stringify(s.management!.shifts[0])).toBe(closed);expect(readDemoState(JSON.stringify(s)).management!.shifts[0].personalTelemetry).toHaveLength(2)})
 it("keeps consent and clinical risk factors private on HSE's body map",()=>{let s=state();s=run(s,{type:"LOGIN",userId:clinic.id},{type:"PERSETUJUAN_MEDIS",pekerjaKode:"W01",jenis:"MCU",aktif:true},{type:"SIMPAN_PROFIL_MEDIS",input:{pekerjaKode:"W01",hipertensi:true,diabetes:true,jantung:false,riwayatPanas:false,obatBerisiko:false,catatan:"Rincian privat"}});expect(signal(s,"kidneys",clinic).explanation).toContain("Hypertension recorded");expect(JSON.stringify(bodyMonitoring(s,hse,"W01",date,now))).not.toContain("Hypertension");expect(JSON.stringify(bodyMonitoring(s,hse,"W01",date,now))).not.toContain("Rincian privat")})
 it("keeps computed physiology and raw metrics private, with consent and device boundaries",()=>{
   const readings:PersonalDeviceEvent[]=Array.from({length:60},(_,index)=>({...band,id:`series-${index}`,observedAt:new Date(now-60*60000+index*60000).toISOString(),batteryPercent:78}))
   const s=ingestPersonalTelemetry(bandState(),readings,now)
   const clinical=bodyMonitoring(s,clinic,"W01",date,now)!
   expect(clinical.bandTrend.length).toBe(60)
   expect(clinical.signals.find(row=>row.key==="band")!.metrics!.find(metric=>metric.label==="Estimated core temperature")!.value).not.toBe("—")
   const admin=USERS.find(row=>row.role==="ADMIN")!
   const administrative=bodyMonitoring(s,admin,"W01",date,now)!
   expect(administrative.signals.find(row=>row.key==="band")).toEqual(clinical.signals.find(row=>row.key==="band"))
   expect(administrative.bandTrend).toEqual(clinical.bandTrend)
   const operational=bodyMonitoring(s,hse,"W01",date,now)!
   expect(operational.bandTrend).toEqual([])
   expect(JSON.stringify(operational)).not.toMatch(/bpm|Estimated core temperature|34[.,]4/)
   expect(signal(s,"band",hse).metrics!.find(metric=>metric.label==="Battery")!.value).toBe("78")
   s.management!.clinic!.consents[0].aktif=false
   const revoked=bodyMonitoring(s,clinic,"W01",date,now)!
   expect(revoked.bandTrend).toEqual([])
   expect(JSON.stringify(revoked)).not.toContain("bpm")
   expect(signal(s,"band",admin).tone).toBe("unknown")
 })
 it("validates optional device numbers and rejects conflicting telemetry metadata",()=>{
   for(const event of [{...band,batteryPercent:101},{...band,batteryPercent:NaN},{...band,activityG:-1}]) expect(ingestPersonalTelemetry(bandState(),[event],now).notice?.tipe).toBe("error")
   const s=ingestPersonalTelemetry(bandState(),[{...band,batteryPercent:78,activityG:.4}],now)
   const before=JSON.stringify(s.management!.shifts[0].personalTelemetry)
   expect(ingestPersonalTelemetry(s,[{...band,batteryPercent:79,activityG:.4}],now).notice?.tipe).toBe("error")
   expect(JSON.stringify(s.management!.shifts[0].personalTelemetry)).toBe(before)
   expect(readDemoState(JSON.stringify(s)).management!.shifts[0].personalTelemetry![0]).toMatchObject({batteryPercent:78,activityG:.4})
 })

 it("redacts restored Band events that do not match an assigned wearing period",()=>{
   const s=bandState();s.management!.shifts[0].personalTelemetry=[band]
   s.management!.shifts[0].bands=[]
   expect(signal(s,"band",clinic).tone).toBe("unknown")
   expect(JSON.stringify(bodyMonitoring(s,clinic,"W01",date,now))).not.toContain("110 bpm")
 })

})
