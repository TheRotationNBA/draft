const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../playbook.js'),'utf8');new Function(code);
const start=code.indexOf('function reportDay('),end=code.indexOf("R['Weekly Performance']",start);assert(start>=0&&end>start);
const c={Date,Number,String,Array,Error};vm.createContext(c);vm.runInContext(code.slice(start,end)+';globalThis.reportQA={reportDay,reportRange,reportEntries,reportText,weeklyGMReminder};',c);
const R=c.reportQA,now=new Date('2026-12-31T15:00:00Z'),S={activity:[{date:'2026-12-28',title:'Fixture Local Activity',score:'90'},{date:'2026-12-27',title:'Last Week'},{date:'2027-01-01',title:'Future'},{date:'bad',title:'Invalid'}]};
assert.equal(R.reportRange(now).start,'2026-12-28');assert.equal(R.reportRange(now).end,'2026-12-31');assert.equal(R.reportEntries(S,R.reportRange(now)).length,1);
const privacy=R.reportText(null,S,false,now);assert.match(privacy,/Unavailable/);assert.doesNotMatch(privacy,/Fixture Local Activity|Last Week|Future|Invalid/);
const body=R.reportText({weekly:0,score:50,entries:1,predictions:25},S,true,now);assert.match(body,/this calendar week: 0/);assert.match(body,/Fixture Local Activity/);assert.doesNotMatch(body,/Last Week|Future|Invalid/);
const ics=R.weeklyGMReminder('20:00',now);assert.match(ics,/RRULE:FREQ=WEEKLY;BYDAY=SU/);assert.match(ics,/T200000/);assert.match(ics,/BEGIN:VALARM/);assert.throws(()=>R.weeklyGMReminder('25:00',now));console.log('Weekly report privacy, date range, fallback and calendar reminder passed');
