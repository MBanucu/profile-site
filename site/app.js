var lang=localStorage.lang||'en';
var trafficStats=null,trafficAnimated=false;
const $=id=>document.getElementById(id);
const DATA={
en:{jobs:[['05/2023 – 02/2024','Specialist E/E Architecture — BMW AG, Munich (via MEGIST GmbH)','Python/Bash scripting, Unreal Engine 5 simulation environment for data generation, CAN-bus recording hardware (X2E Xoraya N4000, Vector VN1640A), Arduino Mega 2560 + MCP2515.'],
['11/2017 – 03/2019','Software Development Engineer, Process Tools — Vector Informatik GmbH, Stuttgart','eASEE/ELEKTRA product solutions: C#/C++ client, Java server, SQL/PL-SQL database; test & verification, requirements reviews; introduced SCRUM into ELEKTRA development.'],
['07/2019 – 09/2020','Scientific-Technical Employee, Software / Image Recognition — Laser-Mikrotechnologie Dr. Kieburg GmbH, Berlin','Machine-specific .NET software and MultiCAM CAD tool in VB.NET for laser micromachining; testing on machines, commissioning, test setups for process development.'],
['10/2019 – 03/2023','Founder — Tesla Model 3 rental, Berlin (one-man company)','Full-stack: website, booking forms, PHP form handling, LaTeX-generated contracts and invoices.'],
['03/2020 – 05/2020','Real-time sensor GUI for a milling machine','C# / WPF + Win2D visualisation of high-rate real-time measurement data.'],
['2021 – 2022','Amazon Flex Block Grabber (Android)','Kotlin, Android Studio.']],
projects:[['phone-router','Android routing directory: a stable name resolves to rotating ephemeral tunnel endpoints for SSH, HTTP and agent terminals — control plane only, data bypasses the tunnel quota. Java 17, Go gadget agent, NixOS resolver.','Android','https://github.com/MBanucu/phone-router'],
['freebuff (fork)','Fork of the Freebuff AI coding agent: reports agent state/session/turn events to the herdr terminal runtime and runs natively on Termux/Android. Published on npm.','AI agents','https://github.com/MBanucu/freebuff'],
['herdr (fork)','Fork of the herdr agent terminal runtime: Freebuff agent identity, Termux/Android platform layer, exact turn events. Rust.','AI agents','https://github.com/MBanucu/herdr'],
['agentphone','Android app that gives an AI agent hands on a phone: visible cursor, taps, typing, swipes and device setup over adb.','Android','https://github.com/MBanucu/agentphone'],
['freebuff-termux-setup','Run the Freebuff CLI natively in Termux without proot, with an LD_PRELOAD shim fixing the terminal-command broker.','AI agents','https://github.com/MBanucu/freebuff-termux-setup'],
['chrome-cdp','Drive Chrome on an Android device over adb and the DevTools Protocol, with no MCP server. Python.','Android','https://github.com/MBanucu/chrome-cdp'],
['muse-mcp','Native Android app serving Gmail filter tools over MCP through its own bundled tunnel. Java.','Android','https://github.com/MBanucu/muse-mcp'],
['freebuff-agent-supervisor','Run parallel Freebuff agents in isolated git worktrees with tmux. Go.','AI agents','https://github.com/MBanucu/freebuff-agent-supervisor'],
['herdr-rtui (contribution)','Contribution to jshawnwang\'s herdr-rtui Android app: accessible terminal panes (android-accessible-terminal 0.6.3) on an app-owned PTY, Termux dependency completely removed and verified use case by use case on my phone.','Android','https://github.com/MBanucu/herdr-rtui/tree/test/accessible-terminal-shell'],
['Optimized Schwarz method in magnetostatics','Bachelor thesis: domain-decomposition FEM simulation with COMSOL; gradient-method coil optimisation for Gauss cannons.','Simulation','https://github.com/MBanucu/application']],
edu:[['2027 –','B.Sc. Mathematics — FernUniversität Hagen, enrolled, starting 2027'],
['10/2024 – 07/2025','M.Sc. Electrical Engineering & IT — KIT'],
['04/2018 – 2019','B.Sc. Mathematics (part-time) — FernUniversität Hagen'],
['10/2014 – 03/2018','B.Sc. Mathematics — University of Stuttgart'],
['10/2013 – 09/2016','B.Sc. Physics — University of Stuttgart'],
['10/2012 – 08/2016','B.Sc. Electrical Engineering & IT — University of Stuttgart (graduated)'],
['09/2009 – 06/2012','Technisches Gymnasium Pforzheim (Abitur)']],
cats:{All:'All','AI agents':'AI agents',Android:'Android',Simulation:'Simulation'},searchPh:'🔍 Search projects…',copy:'copy',copied:'Email copied ✓',noMatch:'No projects match.'},
de:{jobs:[['05/2023 – 02/2024','Spezialist E/E Architektur — BMW AG, München (über MEGIST GmbH)','Python-/Bash-Skripte, Unreal-Engine-5-Simulationsumgebung zur Datengenerierung, CAN-Bus-Aufzeichnungshardware (X2E Xoraya N4000, Vector VN1640A), Arduino Mega 2560 + MCP2515.'],
['11/2017 – 03/2019','Softwareentwicklungsingenieur, Process Tools — Vector Informatik GmbH, Stuttgart','Produktlösungen auf Basis von eASEE/ELEKTRA: C#/C++-Client, Java-Server, SQL/PL-SQL-Datenbank; Test und Verifikation, Anforderungs-Reviews; SCRUM in der ELEKTRA-Entwicklung eingeführt.'],
['07/2019 – 09/2020','Wissenschaftlich-technischer Mitarbeiter, Software / Bilderkennung — Laser-Mikrotechnologie Dr. Kieburg GmbH, Berlin','Maschinenspezifische .NET-Software und CAD-Werkzeug MultiCAM in VB.NET für Lasermikrobearbeitung; Tests an den Maschinen, Inbetriebnahme, Versuchsaufbauten zur Prozessentwicklung.'],
['10/2019 – 03/2023','Gründer — Tesla-Model-3-Vermietung, Berlin (Einzelunternehmen)','Full-Stack: Website, Buchungsformulare, PHP-Formularverarbeitung, mit LaTeX generierte Verträge und Rechnungen.'],
['03/2020 – 05/2020','Echtzeit-Sensor-GUI für eine Fräsmaschine','Visualisierung hochratiger Echtzeit-Messdaten mit C# / WPF + Win2D.'],
['2021 – 2022','Amazon Flex Block Grabber (Android)','Kotlin, Android Studio.']],
projects:[['phone-router','Android-Routing-Verzeichnis: Ein stabiler Name löst zu rotierenden Tunnel-Endpunkten für SSH, HTTP und Agenten-Terminals auf. Java 17, Go-Gadget-Agent, NixOS-Resolver.','Android','https://github.com/MBanucu/phone-router'],
['freebuff (Fork)','Fork des Freebuff-KI-Coding-Agenten: meldet Agentenstatus und Turn-Ereignisse an die herdr-Laufzeit und läuft nativ auf Termux/Android. Auf npm veröffentlicht.','KI-Agenten','https://github.com/MBanucu/freebuff'],
['herdr (Fork)','Fork der herdr-Agenten-Terminal-Laufzeit: Freebuff-Identität, Termux/Android-Schicht, exakte Turn-Ereignisse. Rust.','KI-Agenten','https://github.com/MBanucu/herdr'],
['agentphone','Android-App, die einem KI-Agenten Hände auf einem Handy gibt: sichtbarer Cursor, Tippen, Schreiben, Wischen und Einrichtung über adb.','Android','https://github.com/MBanucu/agentphone'],
['freebuff-termux-setup','Die Freebuff-CLI nativ in Termux ohne proot ausführen, mit LD_PRELOAD-Shim für den Terminal-Befehls-Broker.','KI-Agenten','https://github.com/MBanucu/freebuff-termux-setup'],
['chrome-cdp','Chrome auf einem Android-Gerät über adb und das DevTools-Protokoll steuern, ohne MCP-Server. Python.','Android','https://github.com/MBanucu/chrome-cdp'],
['muse-mcp','Native Android-App, die Gmail-Filterwerkzeuge über MCP bereitstellt. Java.','Android','https://github.com/MBanucu/muse-mcp'],
['freebuff-agent-supervisor','Parallele Freebuff-Agenten in isolierten Git-Worktrees mit tmux ausführen. Go.','KI-Agenten','https://github.com/MBanucu/freebuff-agent-supervisor'],
['herdr-rtui (Beitrag)','Beitrag zu jshawnwangs herdr-rtui-Android-App: barrierefreie Terminal-Panes (android-accessible-terminal 0.6.3) an einem app-eigenen PTY, Termux-Abhängigkeit vollständig entfernt und Anwendungsfall für Anwendungsfall auf meinem Handy verifiziert.','Android','https://github.com/MBanucu/herdr-rtui/tree/test/accessible-terminal-shell'],
['Optimierte Schwarz-Methode in der Magnetostatik','Bachelorarbeit: Gebietszerlegungs-FEM-Simulation mit COMSOL; Gradientenverfahren zur Spulenoptimierung für Gauß-Kanonen.','Simulation','https://github.com/MBanucu/application']],
edu:[['2027 –','B.Sc. Mathematik — FernUniversität Hagen, eingeschrieben, Start 2027'],
['10/2024 – 07/2025','M.Sc. Elektrotechnik & Informationstechnik — KIT'],
['04/2018 – 2019','B.Sc. Mathematik (Teilzeit) — FernUniversität Hagen'],
['10/2014 – 03/2018','B.Sc. Mathematik — Universität Stuttgart'],
['10/2013 – 09/2016','B.Sc. Physik — Universität Stuttgart'],
['10/2012 – 08/2016','B.Sc. Elektrotechnik & Informationstechnik — Universität Stuttgart (abgeschlossen)'],
['09/2009 – 06/2012','Technisches Gymnasium Pforzheim (Abitur)']],
cats:{All:'Alle','AI agents':'KI-Agenten',Android:'Android',Simulation:'Simulation'},searchPh:'🔍 Projekte suchen…',copy:'kopieren',copied:'E-Mail kopiert ✓',noMatch:'Keine Projekte gefunden.'}};

const DETAILS={
en:{jobs:['E/E architecture specialist for BMW AG in Munich via MEGIST: Python and Bash scripts, a realistic Unreal Engine 5 simulation environment for data generation, configuration of X2E Xoraya N4000 and Vector VN1640A hardware for recording and analysing CAN-bus signals, and an Arduino Mega 2560 with Ethernet Shield and MCP2515 controlling in-car data-recording hardware energy-efficiently.',
'Process Tools department: product solutions based on the eASEE process tool, mapping customer processes and requirements onto eASEE and ELEKTRA; test specifications, issue analysis and test execution; requirements specification and review; ELEKTRA features implemented and tested in the C#/C++ client, Java server and SQL/PL-SQL database; introduced SCRUM into ELEKTRA development.',
'Software development and image-recognition processes: design and implementation of machine-specific .NET software including the MultiCAM CAD tool in VB.NET, software testing on the laser machines, commissioning support, maintenance of existing programs, and test programs and experimental setups for concept validation and process development.',
'One-man company renting a Tesla Model 3 in Berlin: Google Business website, Jotform booking, PHP form handling, contracts and invoices generated with LaTeX.',
'Real-time GUI analysing large amounts of sensor data from a milling machine: C#, WPF, Win2D, Git.',
'Android app in Kotlin (Android Studio) automating Amazon Flex block grabbing.'],
projects:['Stable ngrok name, rotating Pinggy/Cloudflare leases, ACK-gated handover, topology-aware local shortcuts, NixOS split-DNS resolver, SSH and HTTP services. This profile site is published through it.',
'Reports idle/working/blocked state, session and exact turn events to herdr; OSC 7501; musl bundle for Termux/Android; 13+ releases on npm as @mbanucu/freebuff.',
'Minimal Freebuff agent identity, Termux/Android platform layer, turn events with exact prompt --wait, notification dedupe, session_ready. Protocol 23 build runs on my phone.',
'Visible cursor, taps, typing, swipes, keys and device setup over its own adb connection, so an AI agent can operate the phone like a person.',
'glibc-runner based setup with an LD_PRELOAD shim fixing the terminal-command broker re-exec (upstream issue #1688).',
'Python tool driving Chrome on Android via adb port-forwarding and the DevTools Protocol, no MCP server needed.',
'Java Android app exposing Gmail filter management as MCP tools, reachable through its own bundled tunnel.',
'Go supervisor running parallel Freebuff agents, each in an isolated git worktree and tmux session.',
'herdr-rtui is jshawnwang\'s project and I contribute to it: I tested the v0.2.11 Android app on my phone, opened discussion issue #561, and built the accessible-terminal integration in my fork on branch test/accessible-terminal-shell. Both terminal tabs are now android-accessible-terminal 0.6.3 panes with the extra-keys grid, fed by the raw byte stream of an app-owned PTY instead of a transcript mirror, and the Termux dependency is completely removed — Gradle dependency, JitPack, imports and reflective PTY calls deleted, CI gates keep it out, and every use case from clean prompt to Ctrl+C, resize, scrollback, colors and --check was verified on the device. Honestly noted: TalkBack itself is still untested, and linking the GPL-3.0-or-later library makes the combined app GPL-covered unlike the Apache-2.0 rest.',
'Bachelor thesis at University of Stuttgart: optimized Schwarz domain decomposition in magnetostatics, FEM with COMSOL, gradient-method coil optimisation.'],
edu:['Distance-university mathematics degree, enrolled with studies starting 2027 after earlier part-time study.','Master studies in electrical engineering and information technology at Karlsruhe Institute of Technology.','Part-time distance study alongside work.','Mathematics studies in Stuttgart.','Physics studies including laboratory practicum and Gauss-cannon projects.','Graduated B.Sc.: bachelor thesis on the optimized Schwarz method in magnetostatics.','Technical secondary school, Abitur.']},
de:{jobs:['Spezialist E/E Architektur für die BMW AG in München über MEGIST: Python- und Bash-Skripte, realitätsnahe Unreal-Engine-5-Simulationsumgebung zur Datengenerierung, Konfiguration von X2E Xoraya N4000 und Vector VN1640A zur Aufzeichnung und Analyse von CAN-Bus-Signalen, Arduino Mega 2560 mit Ethernet Shield und MCP2515 zur energieeffizienten Steuerung von Daten-Aufzeichnungshardware im Auto.',
'Abteilung Process Tools: Produktlösungen auf Basis des Prozesswerkzeugs eASEE, Abbildung von Kundenprozessen und Anforderungen auf eASEE und ELEKTRA; Testspezifikationen, Issue-Analyse und Testdurchführung; Anforderungsspezifikation und Review; ELEKTRA-Features im C#/C++-Client, Java-Server und in der SQL/PL-SQL-Datenbank; SCRUM in der ELEKTRA-Entwicklung eingeführt.',
'Entwicklung und Programmierung Software/Bilderkennungsprozesse: Entwurf und Umsetzung maschinenspezifischer .NET-Software inklusive CAD-Werkzeug MultiCAM in VB.NET, Softwaretests an den Lasermaschinen, Unterstützung bei der Inbetriebnahme, Wartung bestehender Programme sowie Testprogramme und Versuchsaufbauten zur Konzeptvalidierung und Prozessentwicklung.',
'Einzelunternehmen zur Vermietung eines Tesla Model 3 in Berlin: Google-Business-Website, Jotform-Buchung, PHP-Formulare, Verträge und Rechnungen mit LaTeX.',
'Echtzeit-GUI zur Analyse großer Sensordatenmengen einer Fräsmaschine: C#, WPF, Win2D, Git.',
'Android-App in Kotlin (Android Studio) zur Automatisierung des Amazon-Flex-Block-Grabbings.'],
projects:['Stabiler ngrok-Name, rotierende Pinggy/Cloudflare-Leases, ACK-gesteuerte Übergabe, topologiebewusste lokale Abkürzungen, NixOS-Split-DNS-Resolver, SSH- und HTTP-Dienste. Diese Profilseite wird darüber veröffentlicht.',
'Meldet Idle/Working/Blocked-Status, Sitzung und exakte Turn-Ereignisse an herdr; OSC 7501; musl-Bundle für Termux/Android; über 13 Releases auf npm als @mbanucu/freebuff.',
'Minimale Freebuff-Agentenidentität, Termux/Android-Plattformschicht, Turn-Ereignisse mit exaktem prompt --wait, Benachrichtigungs-Dedupe, session_ready. Protokoll-23-Build läuft auf meinem Handy.',
'Sichtbarer Cursor, Tippen, Schreiben, Wischen, Tasten und Geräteeinrichtung über die eigene adb-Verbindung, damit ein KI-Agent das Handy wie ein Mensch bedienen kann.',
'Setup auf glibc-Runner-Basis mit LD_PRELOAD-Shim, der den Re-Exec des Terminal-Befehls-Brokers repariert (Upstream-Issue #1688).',
'Python-Werkzeug, das Chrome auf Android über adb-Port-Forwarding und das DevTools-Protokoll steuert, ohne MCP-Server.',
'Java-Android-App, die Gmail-Filterverwaltung als MCP-Werkzeuge bereitstellt, erreichbar durch den eigenen Tunnel.',
'Go-Supervisor, der parallele Freebuff-Agenten in isolierten Git-Worktrees und tmux-Sitzungen ausführt.',
'herdr-rtui ist jshawnwangs Projekt und ich trage dazu bei: Ich testete die v0.2.11-Android-App auf meinem Handy, öffnete das Diskussions-Issue #561 und baute die Accessible-Terminal-Integration in meinem Fork auf dem Branch test/accessible-terminal-shell. Beide Terminal-Tabs sind jetzt android-accessible-terminal-0.6.3-Panes mit Extra-Tastenraster, gespeist vom rohen Byte-Strom eines app-eigenen PTY statt einer Transkript-Spiegelung, und die Termux-Abhängigkeit ist vollständig entfernt — Gradle-Abhängigkeit, JitPack, Imports und reflektive PTY-Aufrufe gelöscht, CI-Gates halten sie draußen, und jeder Anwendungsfall vom sauberen Prompt über Ctrl+C, Resize, Scrollback und Farben bis --check wurde auf dem Gerät verifiziert. Ehrlich notiert: TalkBack selbst ist noch ungetestet, und das Linken der GPL-3.0-or-later-Library macht die kombinierte App GPL-abgedeckt, anders als der Apache-2.0-Rest.',
'Bachelorarbeit an der Universität Stuttgart: optimierte Schwarz-Gebietszerlegung in der Magnetostatik, FEM mit COMSOL, Gradientenverfahren zur Spulenoptimierung.'],
edu:['Fernstudium Mathematik, eingeschrieben mit Studienstart 2027 nach früherem Teilzeitstudium.','Masterstudium Elektrotechnik und Informationstechnik am Karlsruher Institut für Technologie.','Teilzeit-Fernstudium neben der Arbeit.','Mathematikstudium in Stuttgart.','Physikstudium inklusive Laborpraktikum und Gauß-Kanonen-Projekten.','Abgeschlossener B.Sc.: Bachelorarbeit zur optimierten Schwarz-Methode in der Magnetostatik.','Technisches Gymnasium, Abitur.']}};
function tile(inner,detail,href){return `<div class="card" onclick="location.href='${href}'"><span class="chev">→</span>${inner}</div>`;}
const SKILLS=['C','C++','C#','Java','Kotlin','Python','Go','Rust','TypeScript','Android','Termux','Linux','NixOS','Docker','Git','Jenkins CI','TDD','CAN / CANoe','Arduino','FEM / COMSOL','LaTeX','Tailscale','AI agents','MCP'];
let pageRender=null;
function applyLang(){
 document.querySelectorAll('[data-en]').forEach(e=>e.textContent=e.dataset[lang]);
 document.documentElement.lang=lang;
 $('langBtn').textContent=lang.toUpperCase();
 if(pageRender)pageRender();
 if(typeof renderTraffic=='function')renderTraffic();
}
$('langBtn').onclick=()=>{lang=lang=='en'?'de':'en';localStorage.lang=lang;applyLang();};
if(localStorage.theme=='light')document.body.classList.add('light');
const syncTheme=()=>$('themeBtn').textContent=document.body.classList.contains('light')?'☀️':'🌙';syncTheme();
$('themeBtn').onclick=()=>{document.body.classList.toggle('light');localStorage.theme=document.body.classList.contains('light')?'light':'dark';syncTheme();};
$('y').textContent=new Date().getFullYear();
function homeInit(){
 const lines=['$ whoami','michael — software engineer','$ ls ~/projects','phone-router  freebuff  herdr  agentphone …','$ ./build.sh && echo shipped','shipped ✓'];
 let li=0,ci=0;const term=$('term');
 (function type(){const line=lines[li];term.textContent=line.slice(0,++ci);
  if(ci<line.length)setTimeout(type,45);else setTimeout(()=>{ci=0;li=(li+1)%lines.length;type();},1600);})();
 document.querySelectorAll('[data-count]').forEach(b=>{const t=+b.dataset.count;let n=0;
  const step=()=>{n+=Math.max(1,Math.ceil(t/40));if(n>=t)n=t;b.textContent=n;if(n<t)setTimeout(step,30);};step();});
}
function renderJobs(){pageRender=()=>{$('jobs').innerHTML=DATA[lang].jobs.map((j,i)=>tile(`<span class="when">${j[0]}</span><h3>${j[1]}</h3><p>${j[2]}</p>`,DETAILS[lang].jobs[i],`detail.html?type=job&i=${i}`)).join('');};applyLang();}
function renderEdu(){pageRender=()=>{$('edu').innerHTML=DATA[lang].edu.map((e,i)=>tile(`<span class="when">${e[0]}</span><p style="margin:.2rem 0">${e[1]}</p>`,DETAILS[lang].edu[i],`detail.html?type=edu&i=${i}`)).join('');};applyLang();}
function renderProjects(){
 let cat='All';
 pageRender=()=>{const d=DATA[lang];$('q').placeholder=d.searchPh;
  $('filters').innerHTML=Object.keys(d.cats).map(c=>`<button data-cat="${c}" class="${c==cat?'on':''}">${d.cats[c]}</button>`).join('');
  document.querySelectorAll('#filters button').forEach(b=>b.onclick=()=>{cat=b.dataset.cat;pageRender();});
  const q=($('q').value||'').toLowerCase();
  $('projects').innerHTML=d.projects.filter(p=>(cat=='All'||p[2]==d.cats[cat])&&(p[0]+p[1]).toLowerCase().includes(q))
   .map(p=>tile(`<h3>${p[0]}</h3><p>${p[1]}</p><span class="when">${p[2]}</span>`,DETAILS[lang].projects[DATA[lang].projects.indexOf(p)],p[0].startsWith('freebuff')?'projects/freebuff/':p[0].startsWith('herdr-rtui')?'projects/herdr-rtui/':p[0].startsWith('herdr (')?'herdr/':`detail.html?type=project&i=${DATA[lang].projects.indexOf(p)}`)).join('')||`<p>${d.noMatch}</p>`;
  $('skills').innerHTML=SKILLS.map(s=>`<span>${s}</span>`).join('');
  document.querySelectorAll('.skills span').forEach(sp=>sp.onclick=()=>{$('q').value=sp.textContent;cat='All';pageRender();});};
 $('q').addEventListener('input',()=>pageRender());
 applyLang();
}
function contactInit(){pageRender=()=>{$('copyBtn').textContent=DATA[lang].copy;};
 $('copyBtn').onclick=async()=>{try{await navigator.clipboard.writeText('michael.banucu@googlemail.com');}catch(e){}
  $('copyBtn').textContent=DATA[lang].copied;setTimeout(()=>pageRender(),1800);};
 applyLang();}
applyLang();

const DOCS={job:{0:[['Arbeitszeugnis MEGIST GmbH (BMW)','docs/arbeitszeugnis-megist-bmw.pdf']],
1:[['Arbeitszeugnis Vector Informatik','docs/arbeitszeugnis-vector.pdf']],
2:[['Arbeitszeugnis Laser-Mikrotechnologie Dr. Kieburg','docs/arbeitszeugnis-kieburg.pdf']]},
edu:{2:[['FernUniversität Hagen — Übersicht über alle Leistungen (Mathematik, 21.12.2018)','docs/fernuni-mathe.pdf']],
3:[['Universität Stuttgart — Mathematik B.Sc., bisher erbrachte Leistungen (16.03.2016, 66 LP, Note 1,3)','docs/stuttgart-mathe-bsc.pdf'],['Universität Stuttgart — Mathematik B.Sc., bisher erbrachte Leistungen (29.10.2016, 66 LP, Note 1,3)','docs/stuttgart-mathe-zeugnis.pdf']],
4:[['Universität Stuttgart — Physik B.Sc., bisher erbrachte Leistungen (16.03.2016, 84 LP, Note 1,7)','docs/stuttgart-physik-bsc.pdf'],['Universität Stuttgart — Physik B.Sc., bisher erbrachte Leistungen (29.10.2016, 102 LP, Note 1,8)','docs/stuttgart-physik-zeugnis.pdf']],
5:[['Universität Stuttgart — Zeugnis über die Bachelorprüfung Elektrotechnik und Informationstechnik (19.08.2016, 180 LP, Gesamtnote gut 2,1)','docs/stuttgart-eit-bachelorzeugnis.pdf'],['Universität Stuttgart — Urkunde Bachelor of Science (B.Sc.) Elektrotechnik und Informationstechnik (19.08.2016)','docs/stuttgart-eit-urkunde.pdf'],['Universität Stuttgart — Elektrotechnik und Informationstechnik B.Sc., bisher erbrachte Leistungen (16.03.2016, 141 LP, Note 1,9)','docs/bsc-eit-stuttgart.pdf'],['Universität Stuttgart — Elektrotechnik und Informationstechnik B.Sc., bisher erbrachte Leistungen (29.10.2016, 180 LP, Note 2,1, inkl. Bachelorarbeit)','docs/stuttgart-eit-zeugnis.pdf']],
6:[['Zeugnis Abitur, Technisches Gymnasium Pforzheim','docs/zeugnis-abitur.pdf']]}};
function renderDetail(){
 const q=new URLSearchParams(location.search),type=q.get('type'),i=+q.get('i');
 const back={job:'work.html',project:'projects.html',edu:'education.html'}[type]||'index.html';
 pageRender=()=>{
  $('back').href=back;
  $('back').textContent='← '+(lang=='de'?'Zurück':'Back');
  const d=DATA[lang];let title,when,desc,extra='';
  if(type=='job'){[when,title,desc]=d.jobs[i];}
  else if(type=='edu'){[when,title]=d.edu[i];desc='';}
  else{title=d.projects[i][0];desc=d.projects[i][1];when=d.projects[i][2];
   extra=`<p><a class="cta" href="${d.projects[i][3]}">GitHub →</a></p>`;
   if(i==8){const L=lang=='de'?[['Konzeptseite: barrierefreies Terminal, Termux entfernt, ein Diagramm pro Anwendungsfall →','projects/herdr-rtui/accessible-terminal.html'],['Diskussion: jshawnwang/herdr-rtui Issue #561 ↗','https://github.com/jshawnwang/herdr-rtui/issues/561'],['Fork-Branch test/accessible-terminal-shell ↗','https://github.com/MBanucu/herdr-rtui/tree/test/accessible-terminal-shell'],['Library android-accessible-terminal ↗','https://github.com/MBanucu/android-accessible-terminal']]:[['Concept page: accessible terminal, Termux removed, one diagram per use case →','projects/herdr-rtui/accessible-terminal.html'],['Discussion: jshawnwang/herdr-rtui issue #561 ↗','https://github.com/jshawnwang/herdr-rtui/issues/561'],['Fork branch test/accessible-terminal-shell ↗','https://github.com/MBanucu/herdr-rtui/tree/test/accessible-terminal-shell'],['android-accessible-terminal library ↗','https://github.com/MBanucu/android-accessible-terminal']];
    extra+=L.map(x=>`<p><a class="cta alt" href="${x[1]}">${x[0]}</a></p>`).join('');}}
  const detail=DETAILS[lang][type=='job'?'jobs':type=='edu'?'edu':'projects'][i];
  const docs=((DOCS[type]||{})[i]||[]).map(x=>`<div class="card"><h3>📄 ${x[0]}</h3><p><a href="${x[1]}#navpanes=${innerWidth>=1100?1:0}&view=FitH" target="_blank">${lang=='de'?'PDF öffnen':'Open PDF'}</a></p><iframe src="${x[1]}#navpanes=${innerWidth>=1100?1:0}&toolbar=0&view=FitH" style="width:100%;height:70vh;border:1px solid #30363d;border-radius:8px;background:#fff"></iframe></div>`).join('');
  document.title=title+' — Michael Banucu';
  $('detail').innerHTML=`<span class="when">${when}</span><h1 style="font-size:1.9rem">${title}</h1><p>${desc}</p><p>${detail}</p>${extra}${docs}`;
 };
 applyLang();
}

// Self-hosted, cookie-free traffic counter. One beacon per rendered page
// view goes to the phone server, which stores only aggregate counters.
// Visiting once with ?notrack=1 excludes this browser from counting
// (?notrack=0 includes it again); the public totals in the footer are
// shown either way.
const trafficBase=(()=>{try{return new URL(document.currentScript.src).pathname.replace(/app\.js$/,'');}catch(e){return '/';}})();
function renderTraffic(){
 if(!trafficStats)return;
 const footer=document.querySelector('footer');if(!footer)return;
 let el=document.getElementById('trafficCounter');
 if(!el){el=document.createElement('span');el.id='trafficCounter';el.className='traffic';footer.appendChild(el);}
 const locale=lang=='de'?'de-DE':'en-US';
 const fmt=n=>n.toLocaleString(locale);
 const since=new Date(trafficStats.since+'T12:00:00').toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric'});
 const visitWord=lang=='de'?(trafficStats.visits==1?'Besuch':'Besuche'):(trafficStats.visits==1?'visit':'visits');
 const viewWord=lang=='de'?(trafficStats.pageviews==1?'Seitenaufruf':'Seitenaufrufe'):(trafficStats.pageviews==1?'page view':'page views');
 const sinceWord=lang=='de'?'seit':'since';
 el.innerHTML=` · 👁 <b id="trafficVisits">${fmt(trafficStats.visits)}</b> ${visitWord} · ${fmt(trafficStats.pageviews)} ${viewWord} ${sinceWord} ${since}`;
 if(!trafficAnimated&&trafficStats.visits>0){
  trafficAnimated=true;
  const target=trafficStats.visits;let n=0;const b=document.getElementById('trafficVisits');
  const step=()=>{n+=Math.max(1,Math.ceil(target/40));if(n>=target)n=target;if(b)b.textContent=fmt(n);if(n<target)setTimeout(step,30);};
  b.textContent='0';step();
 }else trafficAnimated=true;
}
function trafficInit(){
 const params=new URLSearchParams(location.search);
 try{
  if(params.get('notrack')=='1')localStorage.notrack='1';
  if(params.get('notrack')=='0')delete localStorage.notrack;
 }catch(e){}
 const loadStats=()=>fetch(trafficBase+'api/stats/public')
  .then(r=>r.ok?r.json():null)
  .then(s=>{if(s){trafficStats=s;renderTraffic();}})
  .catch(()=>{});
 let excluded=false;
 try{excluded=localStorage.notrack=='1';}catch(e){}
 if(excluded||navigator.doNotTrack=='1'){loadStats();return;}
 let newVisit=false;
 try{
  newVisit=!sessionStorage.trafficVisit;
  sessionStorage.trafficVisit='1';
 }catch(e){newVisit=true;}
 let path=location.pathname;
 if(trafficBase!='/'&&path.startsWith(trafficBase))path='/'+path.slice(trafficBase.length);
 if(path.endsWith('/detail.html')&&params.get('type'))
  path+='?type='+encodeURIComponent(params.get('type'))+'&i='+encodeURIComponent(params.get('i')||'');
 let referrerHost='';
 try{
  if(document.referrer){
   const host=new URL(document.referrer).hostname;
   if(host&&host!=location.hostname)referrerHost=host;
  }
 }catch(e){}
 const payload={path:path,lang:lang,new_visit:newVisit,referrer_host:referrerHost};
 if(params.get('ref'))payload.ref=params.get('ref');
 const send=()=>fetch(trafficBase+'api/hit',{method:'POST',keepalive:true,
   headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
  .then(loadStats).catch(loadStats);
 if(document.prerendering)
  document.addEventListener('prerenderingchange',send,{once:true});
 else send();
}
trafficInit();
