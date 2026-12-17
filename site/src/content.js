// Every word on the site, rewritten in Shikher's voice (see VOICE.md). Drop-in for content.js.
import {asset} from './assets.js';

export const ME = {line: "I'm the founder of Signal and storeOS. It's me and my Claude, twenty four hours a day."};

// Personalised links: shikher.me/?for=<slug>. Unknown slugs use the raw text as the name.
// slug: {name, line}. Add one per company you write to; ?for=<slug> greets them (and blender/tools/og_for.cjs makes the preview).
export const VISITORS = {};
export const DEFAULT_BANNER = "You're on the roof · mind the wires";

// His songs on repeat, each linked to the track on Spotify.
export const SONGS = [
  ["Nahin Milta", "Bayaan", "0cUdmruT6kjxa5KpteSdwc"], ["Tum Se Tum Tak", "Niyam", "4uAQEXmgvtEDKQgeyYrlUd"], ["Un Ka Andaz-e-Karam", "Nusrat Fateh Ali Khan", "0E6QhCXtTz8vXKTdgFf1rE"],
  ["Roya Tha!", "AMAN", "2XR2zint0bHYy6lzF524Xa"], ["Jaadugari", "AMAN", "1EN4WMiQwUpEiuHkXzhKJk"], ["Faasla", "Madhur Sharma, Ravator", "0TuDuwsT38vxn6l0Htmhbn"], ["I Met Her Again", "Maan Panu, tav", "0iAV4HUaAXBZ4U1EBNVM94"],
  ["FEAR", "NF", "3HfKlhohNNTLIv2t9uvmzz"], ["Another Love", "Tom Odell", "3JvKfv6T31zO0ini8iNItO"], ["Atlantis", "Seafret", "1Fid2jjqsHViMX6xNH70hE"]];
export const PANELS = {
  me: {style: "pass", title: "Shikher Jha", tag: "Jha Sahab, if you knew me in school", body: `
    <div class="pass-row"><span>Founder of</span><b>Signal, storeOS</b></div>
    <div class="pass-row"><span>Builds</span><b>Backend & AI systems</b></div>
    <div class="pass-row"><span>Was on the founding team of</span><b>Samora (YC W26)</b></div>
    <div class="pass-row"><span>Joining</span><b>Amazon</b></div>
    <div class="pass-row"><span>Saddest day in three years</span><b>Claude limit ran out</b></div>
    <p class="links"><a href="https://github.com/shikherjha" target="_blank">GitHub</a><a href="https://linkedin.com/in/shikher-jha-1b9853292" target="_blank">LinkedIn</a><a href="mailto:jhashikher@gmail.com">Mail me</a></p>`},
  signal: {style: "tab", title: "Signal", tag: "founder · live", body: `<div class="bill">
    <div class="top"><b>Signal</b><span>FOUNDER · LIVE · TAB</span></div>
    <div class="say">Your shot, served straight up.</div>
    <div class="row"><span>Jobs read every day</span><b>thousands</b></div>
    <div class="row"><span>Open jobs it holds, India</span><b>~34K</b></div>
    <div class="row"><span>People using it</span><b>500+</b></div>
    <div class="row"><span>Actually paying</span><b>30+</b></div>
    <div class="row"><span>New signups a day</span><b>15–20</b></div>
    <p>Nobody wants to fill the same form 400 times. Signal reads company career pages, shows you the jobs you can actually get, then fills the application. Or turn on autopilot and it applies for you.</p>
    <p>I was starving, and still Signal was running. The first person paid within a day of me switching payments on. I don't know them. It felt so good.</p>
    <p class="links"><a class="ext" href="https://getsig.in" target="_blank">getsig.in →</a><a class="work" href="work/signal.html" data-work="signal">How I built it →</a></p></div>`},
  storeos: {style: "bill2", title: "storeOS", tag: "founder · private beta", body: `<div class="rc">
    <div class="wm">store<i>OS</i></div><div class="c">founder · private beta · bill no. 0015</div><hr>
    <div class="r" id="sellrow"><span>1 x what you sell</span><b>one line</b></div>
    <div class="r"><span>1 x live store</span><b>&lt;2 min</b></div>
    <div class="r"><span>1 x change, by chat or voice</span><b>~170 ms</b></div>
    <div class="r"><span>1 x your yes</span><b>required</b></div><hr>
    <div class="r"><span>Brands using it weekly</span><b>15</b></div>
    <div class="r"><span>On the waitlist</span><b>100</b></div><hr>
    <b>TOTAL: your shop is open. Go sell.</b>
    <div class="c" style="margin-top:8px">You run the business. storeOS runs the store.</div></div>
    <form id="sellf" class="sell"><label for="sellin">Try it on the board behind you. What do you sell?</label><div><input id="sellin" maxlength="40" placeholder="hand-made candles" autocomplete="off"><button>Build it</button></div></form>
    <p class="links"><a class="work" href="work/storeos.html" data-work="storeos">How I built it →</a><a href="https://storeos.in" target="_blank">storeos.in →</a></p>`},
  samora: {style: "std", title: "Samora", tag: "YC W26 · founding team", body: `<div class="meter"><span>STD · ISD · PCO</span><b>JUN–NOV</b></div>
    <div class="slip"><h3>SAMORA AI · YC W26</h3><div class="c">2026 · founding team · software engineer</div><hr>
    <div class="r"><span>Joined as</span><b>intern</b></div>
    <div class="r"><span>Ended up on</span><b>founding team</b></div>
    <div class="r"><span>First agent harness</span><b>built</b></div>
    <div class="r"><span>Medical chronology engine</span><b>built</b></div>
    <div class="r"><span>Call dispatcher, concurrency</span><b>worked on</b></div>
    <div class="r"><span>Observability</span><b>every service</b></div>
    <div class="r"><span>Human takeover</span><b>voice · SMS · iOS</b></div><hr>
    One call, one operator. Two people never grab the same call. I tested that more times than I'd like to admit.<hr>
    <div class="c">Joined in June while still at Auric. Did both till mid July, shipped at both.</div></div>
    <p class="links"><a class="work" href="work/samora.html" data-work="samora">How I built it →</a></p>`},
  films: {style: "ticket", title: "Bedsheet Cinema", tag: "Admit one · rooftop · the ones I'd watch again", body: `
    <ol class="films"><li>Your Name<span>watched a lot</span></li><li>Atonement</li><li>Better Days<span>the Chinese one</span></li><li>The Perks of Being a Wallflower</li><li>Good Will Hunting</li><li>About Time</li><li>Me Before You</li><li>'96<span>the Tamil one</span></li><li>October</li><li>Rockstar</li><li>Laila Majnu</li><li>Sardar Udham</li><li>Weathering with You</li><li>I Want to Eat Your Pancreas</li><li>The Garden of Words</li><li>Dune</li><li>Avengers</li><li>Harry Potter<span>Ravenclaw, probably</span></li></ol>`},
  projects: {style: "code", title: "projects.go", tag: "some people watch films to relax", body: `
<pre><i>// my comfort, my hobby: build it, break it, build it again</i>
<b>relay</b>   := HackOn{ by: <s>"Amazon"</s>, rank: <u>4</u>, of: <u>70000</u> }  <i>// AI returns</i>
<b>corridor</b> := Route{ for: <s>"trucks"</s>, forecast: <s>"at arrival"</s> }
<b>dowel</b>   := Memory{ remembers: <s>"why the code changed"</s> }
<b>hisaab</b>  := Voice{ lang: <s>"Hindi"</s>, for: <s>"wages owed"</s> }

<i>// TODO: sleep</i></pre>
    <p class="links"><a class="work" href="work/relay.html" data-work="relay">How Relay works →</a><a class="work" href="work/corridor.html" data-work="corridor">Corridor →</a><a class="work" href="work/dowel.html" data-work="dowel">Dowel →</a></p>`},
  standings: {style: "board", title: "The scoreboard", tag: "contests and hackathons", body: `
    <div class="top"><img src="${asset("m/board/big4.webp")}" alt="4"><p><b>4th in the country</b>HackOn with Amazon, out of 70,000+. We built Relay, which decides what should happen to a returned item.</p></div>
    ${[["Meta Hacker Cup", "rank, round 2", "1531"], ["LeetCode", "Knight, top 3%", "2000"], ["CodeChef", "4 star, global rank 44", "1871"], ["Codeforces", "Expert", "1642"], ["TCS CodeVita", "of 20,000, round 2", "895"]].map(([n, t, v], i) => `<div class="rw"><p><b>${n}</b>${t}</p><span class="pl" role="img" aria-label="${v}">${[...v].map((c, k) => `<img src="${asset(`m/board/n${c}.webp`)}" alt="" style="animation-delay:${.25 + i * .12 + k * .05}s">`).join("")}</span></div>`).join("")}
    <p class="links"><a class="work" href="work/relay.html" data-work="relay">How Relay works →</a></p>`},
  songs: {style: "songs", title: "On repeat", tag: "my headphones, right now", body: `<ol>${SONGS.map(([t, a, id]) => `<li><button data-song="${id}"><i></i><span><b>${t}</b>${a}</span></button><a href="https://open.spotify.com/track/${id}" target="_blank" rel="noopener" aria-label="Open ${t} in Spotify">Spotify ↗</a></li>`).join("")}</ol><div class="deck"><p>Pick one and press play. Full song if you're signed in to Spotify, a short preview if not.</p></div>`},
  virtual: {style: "virtual", title: "Talk to virtual me", tag: "an AI with my voice and my memory", body: `
    <p>It's an AI with my cloned voice. I told it about my work, my flatmates and my opinions. Now it talks to you.</p>
    <p>Use it as our first call. You don't have to send me three slots for Thursday.</p>
    <ul><li>“What broke in Signal, and what did you do?”</li><li>“Why should I hire you and not someone with five years?”</li><li>“What are you bad at?”</li></ul>
    <p class="links"><a href="#" data-talk>Start talking</a><a class="work" href="work/call.html" data-work="call">How I built it →</a></p>
    <small>Uses your microphone. Five minutes at most. The call isn't recorded. If it doesn't know, it says so, and you can mail the real me.</small>`},
  // the four stickers on the laptop lid (peel one off and this is the back of it)
  relay: {style: "flex", title: "Relay", tag: "HackOn with Amazon · 4th of 70,000+", body: `
    <p class="big">Where should a returned kurta go next?</p>
    <p>A return travels back to a warehouse, waits, and can end up worth less than the trip. Relay decides who should own it next, the moment someone taps return. Two of us built it. I built the API, the decision engine in Go, the web app and the contracts between them.</p>
    <p class="links"><a class="work" href="work/relay.html" data-work="relay">How Relay works →</a></p>`},
  corridor: {style: "flex", title: "Corridor", tag: "truck routing · live", body: `
    <p class="big">The weather where the truck will be, not where it is.</p>
    <p>Which road, and when do you leave? Corridor finds three truck routes, works out when the truck will really reach each part of each one, reads the forecast for that place at that hour, and picks the safest.</p>
    <p class="links"><a class="work" href="work/corridor.html" data-work="corridor">How I built it →</a><a href="https://corridor.shikher.me" target="_blank" rel="noopener">Open the live app →</a></p>`},
  dowel: {style: "flex", title: "Dowel", tag: "developer tool", body: `
    <p class="big">Makes the coding agent remember what you decided.</p>
    <p>A coding agent starts every task with no memory of last week. Dowel records what you decide about a change, ties it to the code, shows it to the next agent when it opens that file, and checks that it still holds. A dowel is the small pin that keeps two joined parts from slipping.</p>
    <p class="links"><a class="work" href="work/dowel.html" data-work="dowel">How I built it →</a></p>`},
  hisaab: {style: "flex", title: "Hisaab", tag: "voice, in Hindi", body: `
    <p class="big">Say it in Hindi. It keeps the tally of wages owed.</p>`},
  tealbox: {style: "flex", title: "Tealbox Digital", tag: "first job · May to Sep 2025", body: `
    <p class="big">First job. First time someone was ready to pay me.</p>
    <p>Built the production backend, then AI agents that live in Slack: competitor funnel reports, a morning KPI brief with memory, ad copy, ad reviews.</p>
    <div class="stats"><div><b>90%</b>less manual toil</div><div><b>80%</b>less analyst effort</div></div>
    <p class="links"><a class="work" href="work/tealbox.html" data-work="tealbox">How I built it →</a></p>`},
  auric: {style: "flex", title: "Auric AI", tag: "SDE intern · May to Jul 2026", body: `
    <p class="big">Satellite images in, clean training data out.</p>
    <p>I owned the pipeline end to end: huge GeoTIFFs streamed in, prepared for annotators, rule checks that box the exact mistake, review by someone else, checked again. A bad label never reaches training.</p>
    <p class="links"><a class="work" href="work/auric.html" data-work="auric">How I built it →</a></p>`},
  amazon: {style: "flex", title: "Amazon", tag: "incoming SDE · not started yet", body: `
    <p class="big">Next station. Doors will open on the left.</p>
    <p>Joining as a software development engineer. Haven't started yet, so no Amazon jokes yet.</p>`},
  route: {style: "metro", title: "Line 1", tag: "where I've been · mind the gap", body: `<ol class="route">
    <li><i></i><b>Tealbox Digital</b><span>2025 · first job · automated the boring stuff</span></li>
    <li><i></i><b>Auric AI</b><span>2026 · satellite images in, clean training data out</span></li>
    <li class="hl"><i></i><b>Samora (YC W26)</b><span>June to November 2026 · founding team · did this and Auric together till mid July</span></li>
    <li class="hl"><i></i><b>storeOS</b><span>2026 · founder · 100 brands waiting</span></li>
    <li class="hl"><i></i><b>Signal</b><span>2026 · founder · 500+ users</span></li>
    <li class="next"><i></i><b>Amazon</b><span>Next station · doors open on the left</span></li></ol>`},
  resume: {style: "paper", title: "My résumé", tag: "uncle's copy", body: `<a class="sheet" href="Shikher-Jha-Resume.pdf" target="_blank" rel="noopener" aria-label="Open my résumé"><img src="${asset("m/resume.webp")}" alt="The first page of my résumé"><i></i></a><p>Uncle still asks what I actually do. So he has a printout. The chai stain is his.</p><p class="links"><a href="Shikher-Jha-Resume.pdf" target="_blank" rel="noopener">Read it</a><a href="Shikher-Jha-Resume.pdf" download>Keep a copy</a></p>`},
};

export const EGGS = {
  cow: "This is Bhola. Couldn't have been any other name.",
  poha: "Indori poha. Best thing you'll ever eat, hands down. At home my mother makes it. I don't eat it outside.",
  dog: "Smokey. First year, we picked up a stray who was about to die and kept him in our hostel room for a month. Not allowed. He slept in my bed.",
  chai: "I don't drink chai. Yes, in Delhi. I'm here for the bun maska.",
  uncle: "Uncle ji, watching me stand at a chai stall and order only bun maska.",
  bhavya: "Bhavya. Watching How I Met Your Mother, again. I talk, he listens. Every time I was down, he was right there. Lying down, but there.",
  bottles: "Don't drink, kids. Don't vape either. Recycle. These are only here because they look good on the shelf. Hi, mummy.",
  poster: "Yes, that wallpaper. It was really there. It stays.",
  cake: "Wenger's rum pastry. It was a gift. The cake was gone in a minute, the box stayed with me for a year and a half. Hopeless romantic.",
  lily: "The bouquet will die. The fake flower never will.",
  tee: "Meta Hacker Cup T-shirt. Cleared round 1, finished 1531 in round 2. I'm a sore loser, so I kept the shirt.",
  ac: "The AC. Faulty. By the end I was sleeping on the hall sofa with the door open.",
  wardrobe: "40% clothes. The other 60% live on the chair.",
  fan: "Speed 5 or nothing.",
  basket: "Laundry basket. Full since June. Don't ask which June.",
  headset: "On repeat: Tumse Tum Tak, Andaz-e-Karam, Roya Tha. I know all the lyrics. Most songs, I don't even need the app.",
  p_lyric: "Nahin Milta, by Bayaan. Right across from my bed. My favourite line in this room.",
  bouquet: "First bouquet I ever got. They say men only get flowers when they're dead. Yeah, they were right. I was barely alive :)",
  p_summer: "All of these are handpicked from Pinterest. Every one means something. This one, summer. I like it more on paper.",
  p_reverie: "For staring at while a bug refuses to die.",
  p_blue: "Sad song, but as a painting. I listen to the sad ones anyway.",
  p_obsession: "Obsession. People play games to relax. I open my laptop.",
  p_city: "I am vengeance. In an auto. By meter, if he agrees.",
  p_remember: "I read it daily. I follow it sometimes.",
  p_satisfy: "Satisfied? Never. However much I get, it's not enough. Working on it. No, I'm not.",
  p_vibe: "Vibe check. Knock first, especially during a deploy.",
  m_slp: "The Metro calms me down. It just keeps moving and you don't have to do anything.",
  m_eat: "Snacking between stations. I cook better than this, honestly. Ask for the white sauce pasta.",
  m_strap: "Headphones in, hand on the strap. NF's Fear, again. Don't talk to me.",
  m_door: "Staring out the door. 18 June 2026, Delhi to Bangalore.",
};

// signs at the edge of the world
export const EDGE = [
  "End of the map. I ran out of RAM before I ran out of ideas.",
  "Rest of Delhi is coming. My Claude limit ran out.",
  "Nothing here. The guy you want is on the wall.",
  "You walked this far? Start up or stalker, mail me either way.",
  "Left unfinished on purpose. We ball.",
  "Smokey would have loved this much space.",
];
export const EDGE_TOASTS = ["That's the whole lane. The rest of Delhi is still loading.", "You found the back of the set. Nothing here, honestly. Go back."];

// Things with no dot still answer when you click them. [object name, label, line]
export const THINGS = {
  roofs: [
    [/^f_auto/, "Auto", "The meter works. Ask him and he'll say it doesn't."],
    [/^f_scooter/, "Scooter", "Somebody's scooter. Not mine."],
    [/^f_cycle/, "Cycle", "Cycle's also not mine."],
    [/^f_tree/, "Tree", "Best parking spot in the lane."],
    [/^f_cot/, "Charpai", "A charpai on the roof in winter sun. Try getting any work done on it."],
    [/^f_solar/, "Solar heater", "Hot water, if the sun agrees."],
    [/^tank/, "Water tank", "You find out it's full when it starts raining on the neighbours."],
    [/^dish/, "Dish", "Nobody has watched TV on this in years. Nobody will remove it either."],
    [/^f_plants/, "Plants", "Someone waters these. Not me."],
    [/^(f_epole|cable)/, "Electric pole", "Which wire goes where? Nobody knows. Don't touch it."],
    [/^line2/, "Clothes", "Drying since morning."],
    [/^fairy/, "Fairy lights", "Diwali got over. These didn't."],
    [/^(gali|blocks)/, "The lane", ""],
  ],
  room: [
    [/^r_bed/, "Bed", "Bhavya's office. Sixteen hours a day, right there."],
    [/^r_desk/, "Desk", "Signal and storeOS were both built here."],
    [/^gear_kb/, "Keyboard", "The whole flat knows when I'm shipping."],
    [/^gear_(mat|cloth)/, "Desk mat", "The cleanest part of the room."],
    [/^r_ottoman/, "Pouffe", "For guests. There are always guests."],
    [/^r_door/, "Door", "Nobody here knocks. Except Uttam."],
  ],
  metro: [],
};
