import {useEffect,useState} from 'react';
const API='http://localhost:8080/api';
type Job={id:number;title:string;company:string;location:string;source:string;url:string;matchScore:number;matchReason:string};
type Application={id:number;status:string;coverLetter:string;job:Job};
export default function App(){
 const [jobs,setJobs]=useState<Job[]>([]),[apps,setApps]=useState<Application[]>([]),[keywords,setKeywords]=useState('Java Spring Boot, AI Engineer'),[locations,setLocations]=useState('Germany, Switzerland, France'),[cv,setCv]=useState(''),[notice,setNotice]=useState('');
 async function load(){try{setJobs(await (await fetch(API+'/jobs')).json());setApps(await (await fetch(API+'/applications')).json())}catch{setNotice('Backend not reachable. Start the Spring Boot service on port 8080.')}}
 useEffect(()=>{load()},[]);
 async function search(){const r=await fetch(API+'/jobs/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({keywords:keywords.split(',').map(x=>x.trim()).filter(Boolean),locations:locations.split(',').map(x=>x.trim()).filter(Boolean)})});setNotice(r.ok?'Search completed':'Search failed');load()}
 async function upload(){const f=(document.getElementById('cvfile') as HTMLInputElement).files?.[0];if(!f)return;const d=new FormData();d.append('file',f);const r=await fetch(API+'/profile/cv',{method:'POST',body:d});setNotice(r.ok?'CV uploaded and parsed':'CV upload failed')}
 async function prepare(id:number){await fetch(`${API}/jobs/${id}/prepare`,{method:'POST'});setNotice('Application draft created; review it below.');load()}
 async function approve(id:number){await fetch(`${API}/applications/${id}/approve`,{method:'POST'});setNotice('Draft approved. Submit it on the employer website, then mark it submitted here.');load()}
 async function markSubmitted(id:number){await fetch(`${API}/applications/${id}/mark-submitted`,{method:'POST'});load()}
 return <main><header><div><small>JAVA 21 · SPRING AI · MULTI-AGENT</small><h1>AI Job Search Agent</h1><p>Discover, match, prepare and track job applications.</p></div><span className="pill">Approval mode enabled</span></header>
 {notice&&<p className="notice">{notice}</p>}
 <section className="panel"><h2>Candidate profile</h2><div className="row"><input id="cvfile" type="file" accept=".pdf,.docx,.txt"/><button onClick={upload}>Upload CV</button></div><p className="muted">PDF, DOCX or TXT. Your CV is stored in your local PostgreSQL database.</p></section>
 <section className="panel"><h2>Find jobs</h2><label>Keywords</label><input value={keywords} onChange={e=>setKeywords(e.target.value)}/><label>Locations</label><input value={locations} onChange={e=>setLocations(e.target.value)}/><button onClick={search}>Search jobs</button></section>
 <section><div className="sectionhead"><h2>Discovered jobs</h2><span>{jobs.length} stored</span></div><div className="cards">{jobs.map(j=><article className="job" key={j.id}><div className="jobtop"><span className="pill">{j.source}</span><b>{Math.round(j.matchScore||0)}% match</b></div><h3>{j.title}</h3><p>{j.company} · {j.location}</p><p className="muted">{j.matchReason}</p><div className="row"><a href={j.url} target="_blank" rel="noreferrer">View original posting ↗</a><button onClick={()=>prepare(j.id)}>Prepare application</button></div></article>)}</div></section>
 <section><div className="sectionhead"><h2>Application tracker</h2><span>{apps.length} drafts / applications</span></div><div className="cards">{apps.map(a=><article className="job" key={a.id}><span className="pill">{a.status}</span><h3>{a.job.title} — {a.job.company}</h3><details><summary>Review cover letter</summary><pre>{a.coverLetter}</pre></details><div className="row">{a.status==='PENDING_APPROVAL'&&<button onClick={()=>approve(a.id)}>Approve draft</button>}{a.status==='APPROVED'&&<button onClick={()=>markSubmitted(a.id)}>Mark submitted</button>}<a href={a.job.url} target="_blank" rel="noreferrer">Open employer application ↗</a></div></article>)}</div></section>
 <footer>Applications are never submitted automatically. Approval records your authorization; complete the actual submission on the employer's site.</footer></main>
}
