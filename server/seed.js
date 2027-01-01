/**
 * Starting content for a brand new install. Once data/content.json exists this
 * file is no longer read: everything is edited from the admin panel.
 */
const CLOUD = 'https://res.cloudinary.com/corjqmhq/image/upload/';

const cloud = (path, width, height) => ({
  url: CLOUD + path,
  publicId: path.replace(/^v\d+\//, '').replace(/\.\w+$/, ''),
  width,
  height,
  alt: '',
});
const local = (name, width, height) => ({ url: `/assets/${name}`, publicId: '', width, height, alt: '' });
const links = (given = {}) => ({ linkedin: '', github: '', instagram: '', twitter: '', portfolio: '', ...given });
const slot = (day, time, title, details = '') => ({ day, time, title, details });
const withIds = (prefix, items) => items.map((item, i) => ({ id: `${prefix}-${i + 1}`, ...item }));

const settings = {
  subtitle: 'Vibe Coding Club of NMIT',
  prompts: [
    'build me a hackathon in 24 hours',
    'turn this idea into an app before lunch',
    'fix the bug, keep the vibe',
    'teach a first-year to ship on day one',
  ],
  about: "Nexora is the Vibe Coding Club of NMIT — a community where coding meets creativity. We believe in building cool things, learning by doing, and vibing together. Whether you're a beginner or a seasoned developer, all branches and skill levels are welcome. Our mission is simple: make tech fun, accessible, and collaborative.",
  interactive: true,
  socials: [
    { id: 'instagram', kind: 'instagram', url: 'https://www.instagram.com/nexora_nmit/' },
    { id: 'linkedin', kind: 'linkedin', url: 'https://www.linkedin.com/company/nexora-nmit/' },
    { id: 'twitter', kind: 'twitter', url: 'https://x.com/NexoraNmit' },
    { id: 'email', kind: 'email', url: 'mailto:nexora@nmit.ac.in' },
  ],
};

const people = {
  founding: [
    { id: 'nalini', name: 'Dr. Nalini N.', role: 'Professor, Dept. of CSE, NMIT', photo: local('nalinin.jpeg', 175, 175), links: links() },
  ],
  advisors: [
    { id: 'vijaya', name: 'Dr. Vijaya Shetty S', role: 'Professor and Head, Dept. of CSE, NMIT', photo: local('vijayashetty.jpeg', 175, 175), links: links() },
    { id: 'sudheer', name: 'Dr. Sudheer Reddy J', role: 'Professor and Director - Curriculum Development and Academics, NDU', photo: local('sudheerreddy.jpeg', 156, 160), links: links() },
  ],
};

const structure = {
  domains: [
    { id: 'tech', name: 'Tech', icon: 'code' },
    { id: 'operations', name: 'Operations', icon: 'settings' },
    { id: 'design', name: 'Design', icon: 'palette' },
    { id: 'content', name: 'Content', icon: 'pen' },
    { id: 'social-media', name: 'Social Media', icon: 'megaphone' },
    { id: 'sponsorship', name: 'Sponsorship', icon: 'handshake' },
  ],
  positions: [
    { id: 'president', title: 'President', scope: 'leadership', level: 1 },
    { id: 'vice-president', title: 'Vice President', scope: 'leadership', level: 2 },
    { id: 'secretary', title: 'Secretary', scope: 'leadership', level: 3 },
    { id: 'club-lead', title: 'Club Lead', scope: 'leadership', level: 1 },
    { id: 'club-co-lead', title: 'Co-Lead', scope: 'leadership', level: 2 },
    { id: 'general-secretary', title: 'General Secretary', scope: 'leadership', level: 3 },
    { id: 'lead', title: 'Lead', scope: 'domain', level: 1 },
    { id: 'co-lead', title: 'Co-Lead', scope: 'domain', level: 2 },
    { id: 'mentor', title: 'Mentor', scope: 'domain', level: 3 },
    { id: 'member', title: 'Member', scope: 'domain', level: 4 },
    { id: 'club-mentor', title: 'Club Mentor', scope: 'support', level: 1 },
  ],
};

const teams = [
  { id: 'team-2026', label: '2026-27', published: false, members: [] },
  {
    id: 'team-2025',
    label: '2025-26',
    published: true,
    members: withIds('m25', [
      { name: "Rudraksh Gajendra Shende", positionId: 'club-lead', domainId: '', title: '', photo: cloud('v1798515669/nexora/members/2025-26-club-lead-rudraksh-gajendra-shen-fe722ce837.jpg', 720, 900), links: links({ linkedin: 'https://www.linkedin.com/in/rudraksh-s-a02800314/', github: 'https://github.com/HyperRudy', instagram: 'https://www.instagram.com/ydurrepyh/', portfolio: 'https://rudyhacx.vercel.app/' }) },
      { name: "Patil Aryan", positionId: 'club-co-lead', domainId: '', title: '', photo: cloud('v1798515670/nexora/members/2025-26-co-lead-patil-aryan-3653c45ee0.jpg', 640, 800), links: links({ linkedin: 'https://www.linkedin.com/in/patil-aryan-1410322b0/', github: 'https://github.com/patilaryan108', instagram: 'https://www.instagram.com/aka.ganesh108/', portfolio: 'https://patil-aryan-portfolio.vercel.app/' }) },
      { name: "Niranjan Chennakrishnasrinivasan", positionId: 'general-secretary', domainId: '', title: '', photo: cloud('v1798515671/nexora/members/2025-26-general-secretary-niranjan-7ea527a25e.jpg', 720, 900), links: links({ linkedin: 'https://www.linkedin.com/in/niranjan-chennakrishnasrinivasan-499063299/', instagram: 'https://www.instagram.com/the_dragonaut/' }) },
      { name: "Gurucharan M.", positionId: 'lead', domainId: 'tech', title: '', photo: cloud('v1798515674/nexora/members/2025-26-tech-lead-gurucharan-6890926853.jpg', 440, 550), links: links({ linkedin: 'https://www.linkedin.com/in/mgurucharan/', github: 'https://github.com/MGurucharan', instagram: 'https://www.instagram.com/guru.ch05/' }) },
      { name: "Nikhil Mirji", positionId: 'lead', domainId: 'operations', title: '', photo: cloud('v1798515672/nexora/members/2025-26-operations-lead-nikhil-mirji-80eea9c725.jpg', 640, 800), links: links({ linkedin: 'https://www.linkedin.com/in/nikhil-mirji/', github: 'https://github.com/nikhilcodes147', instagram: 'https://www.instagram.com/star_guy_nikhil/' }) },
      { name: "Dhananjaya K", positionId: 'lead', domainId: 'design', title: '', photo: cloud('v1798515670/nexora/members/2025-26-design-lead-dhananjaya-2d145fe686.jpg', 900, 1125), links: links({ linkedin: 'https://www.linkedin.com/in/dhananjaya-k-981452355', github: 'https://github.com/theDjay2529', instagram: 'https://www.instagram.com/djay.in' }) },
      { name: "Prathamesh D M", positionId: 'lead', domainId: 'social-media', title: '', photo: cloud('v1798515673/nexora/members/2025-26-social-media-lead-prathamesh-800042ac56.jpg', 1000, 1250), links: links({ linkedin: 'https://in.linkedin.com/in/prathamesh-dayanand-meghannavar-b78980348', instagram: 'https://www.instagram.com/prathamesh_165/' }) },
      { name: "Rudransh Karan", positionId: 'lead', domainId: 'sponsorship', title: '', photo: cloud('v1798515673/nexora/members/2025-26-sponsorship-lead-rudransh-karan-06ad99bc73.jpg', 1000, 1250), links: links({ linkedin: 'https://www.linkedin.com/in/rudransh-karan', github: 'https://github.com/RudranshKaran', instagram: 'https://www.instagram.com/rudranshkaran', twitter: 'https://x.com/rudransh_karan', portfolio: 'https://rudranshkaran.tech' }) },
    ]),
  },
];

const gallery = [
  {
    id: 'vibe-thon-2026',
    title: 'Vibe-thon 2026',
    slug: 'vibe-thon-2026',
    date: '2026-05-02',
    description: '',
    published: true,
    photos: withIds('vt', [
      { image: cloud('v1798797325/nexora/gallery/vibe-thon-2026-nexora-team-with-judges-a-9cb8a829fa.jpg', 2600, 1950), caption: '', featured: true },
      { image: cloud('v1798797325/nexora/gallery/vibe-thon-2026-host-2-fe21e5f246.jpg', 1958, 2600), caption: '', featured: true },
      { image: cloud('v1798797327/nexora/gallery/vibe-thon-2026-host-1-1068ef1ebb.jpg', 1958, 2600), caption: '', featured: false },
      { image: cloud('v1798797326/nexora/gallery/vibe-thon-2026-host-3-6ae7e34e37.jpg', 1958, 2600), caption: '', featured: false },
      { image: cloud('v1798797327/nexora/gallery/vibe-thon-2026-host-4-f0512e97ca.jpg', 1163, 2600), caption: '', featured: false },
      { image: cloud('v1798797327/nexora/gallery/vibe-thon-2026-host-5-b925f47856.jpg', 1163, 2600), caption: '', featured: false },
      { image: cloud('v1798797328/nexora/gallery/vibe-thon-2026-teams-building-in-the-lab-5971d7589c.jpg', 2600, 1950), caption: '', featured: true },
      { image: cloud('v1798797330/nexora/gallery/vibe-thon-2026-teams-building-other-side-9df3c713fa.jpg', 2600, 1950), caption: '', featured: false },
      { image: cloud('v1798797328/nexora/gallery/vibe-thon-2026-vibe-a-thon-shirt-at-the--b631627657.jpg', 1950, 2600), caption: '', featured: false },
      { image: cloud('v1798797329/nexora/gallery/vibe-thon-2026-audience-in-the-hall-7498d06c6a.jpg', 1950, 2600), caption: '', featured: false },
      { image: cloud('v1798797329/nexora/gallery/vibe-thon-2026-speech-1-5cffc8923b.jpg', 1950, 2600), caption: '', featured: false },
      { image: cloud('v1798797330/nexora/gallery/vibe-thon-2026-speech-2-099afdfd35.jpg', 1950, 2600), caption: '', featured: false },
      { image: cloud('v1798797330/nexora/gallery/vibe-thon-2026-guests-applauding-c25a8bbe62.jpg', 1950, 2600), caption: '', featured: false },
      { image: cloud('v1798797331/nexora/gallery/vibe-thon-2026-memento-for-a-judge-b768c1128f.jpg', 1950, 2600), caption: '', featured: false },
      { image: cloud('v1798797332/nexora/gallery/vibe-thon-2026-winner-cd0eacb0d3.jpg', 2600, 1950), caption: '', featured: true },
      { image: cloud('v1798797332/nexora/gallery/vibe-thon-2026-first-runner-up-1e2aff541d.jpg', 2600, 1950), caption: '', featured: false },
      { image: cloud('v1798797332/nexora/gallery/vibe-thon-2026-second-runner-up-c378013d22.jpg', 2600, 1950), caption: '', featured: false },
      { image: cloud('v1798797333/nexora/gallery/vibe-thon-2026-ai-and-automation-winner-d1a6346efa.jpg', 2600, 1950), caption: '', featured: false },
      { image: cloud('v1798797334/nexora/gallery/vibe-thon-2026-healthcare-and-social-imp-3d8d20f835.jpg', 2600, 1950), caption: '', featured: false },
      { image: cloud('v1798797334/nexora/gallery/vibe-thon-2026-fintech-and-digital-econo-63ec80fa81.jpg', 2600, 1950), caption: '', featured: false },
      { image: cloud('v1798797335/nexora/gallery/vibe-thon-2026-open-innovation-winner-b1ba238b21.jpg', 2600, 1950), caption: '', featured: false },
      { image: cloud('v1798797334/nexora/gallery/vibe-thon-2026-sustainability-and-smart--78b42e95e1.jpg', 2600, 1950), caption: '', featured: false },
      { image: cloud('v1798797335/nexora/gallery/vibe-thon-2026-judges-and-faculty-1543b06a96.jpg', 2600, 1950), caption: '', featured: true },
      { image: cloud('v1798797335/nexora/gallery/vibe-thon-2026-after-the-event-bfc3d12789.jpg', 1950, 2600), caption: '', featured: false },
    ]),
  },
  {
    id: 'highlights',
    title: 'Inauguration ceremony',
    slug: 'inauguration-ceremony',
    date: '',
    description: 'Moments from Nexora sessions and events.',
    published: true,
    photos: withIds('hl', [
      { image: cloud('v1798515675/nexora/gallery/highlight-1-497acd5c11.jpg', 1280, 720), caption: '', featured: true },
      { image: cloud('v1798515676/nexora/gallery/highlight-2-583727d571.jpg', 1280, 720), caption: '', featured: false },
      { image: cloud('v1798515676/nexora/gallery/highlight-3-00cc56059d.jpg', 1280, 720), caption: '', featured: false },
      { image: cloud('v1798515677/nexora/gallery/highlight-4-66db210a71.jpg', 1280, 720), caption: '', featured: false },
      { image: cloud('v1798515678/nexora/gallery/highlight-5-f1a8862600.jpg', 1280, 720), caption: '', featured: true },
      { image: cloud('v1798515679/nexora/gallery/highlight-6-3884137606.jpg', 1280, 720), caption: '', featured: false },
      { image: cloud('v1798515680/nexora/gallery/highlight-7-28acc6238c.jpg', 1117, 605), caption: '', featured: false },
    ]),
  },
];

const events = [
  {
    id: 'vibeathon-2026',
    name: 'VIBE-A-THON 2026',
    slug: 'vibeathon-2026',
    tagline: 'Where imagination meets execution',
    summary: "A 24-hour coding marathon where imagination meets execution. Build real-world solutions, collaborate with top talent, and win exciting prizes. Whether you're a seasoned developer or a passionate beginner, this is your chance to showcase your skills.",
    badges: ['Hackathon', '24 Hours'],
    published: true,
    onHome: false,
    startAt: '2026-05-02T16:00',
    endAt: '2026-05-03T16:00',
    dateText: '2nd - 3rd May 2026',
    registerOpen: false,
    venue: 'NMIT, Yelahanka',
    registerUrl: 'https://unstop.com/p/vibe-a-thon-2026-nitte-meenakshi-institute-of-technology-nmit-yelahanka-1663230?rstatus=1',
    registerLabel: 'Register on Unstop',
    banner: null,
    logo: null,
    theme: { accent: '#00f0ff', second: '#facc15', effect: 'circuit', layout: 'center' },
    blocks: [
      {
        id: 'prizes', type: 'prizes', title: 'Rewards & Prizes', visible: true, onHome: true,
        intro: 'Compete for a massive prize pool and exclusive track rewards! Build something amazing and take home the cash.',
        items: withIds('prize', [
          { place: '1st Place', amount: '₹40,000', note: 'Cash', tone: 'gold' },
          { place: '2nd Place', amount: '₹25,000', note: 'Cash', tone: 'silver' },
          { place: '3rd Place', amount: '₹15,000', note: 'Cash', tone: 'bronze' },
        ]),
      },
      {
        id: 'tracks', type: 'tracks', title: 'Track Prizes', intro: '', visible: true, onHome: false,
        items: withIds('track', [
          { title: 'Healthcare and Med-Tech', prize: '₹10,000 cash', description: '', icon: 'heart' },
          { title: 'Fintech and Financial Inclusion', prize: '₹10,000 cash', description: '', icon: 'coins' },
          { title: 'Sustainability and Climate Tech', prize: '₹10,000 cash', description: '', icon: 'leaf' },
          { title: 'AI and Automation', prize: '₹10,000 cash', description: '', icon: 'cpu' },
          { title: 'Open Innovation', prize: '₹10,000 cash', description: '', icon: 'lightbulb' },
        ]),
      },
      {
        id: 'timeline', type: 'timeline', title: 'Event Timeline', intro: '', visible: true, onHome: false,
        items: withIds('slot', [
          slot('Day 1', "04:00–04:30 PM", "Inauguration", "Opening, rules, and instructions"),
          slot('Day 1', "04:30–05:00 PM", "Team Preparation", "Seating arrangements and system checks"),
          slot('Day 1', "05:00–08:00 PM", "Hackathon Session I", "Start of VIBE-A-THON"),
          slot('Day 1', "08:00–09:00 PM", "Dinner Break", "Dinner for everyone"),
          slot('Day 1', "09:00 PM–08:30 AM", "Hackathon Session I (Contd.)", "Continuation of the hackathon"),
          slot('Day 2', "08:30–09:00 AM", "Progress Submission I", "Video demonstrations of the projects. Breakfast for the judges, 08:00–09:00 AM"),
          slot('Day 2', "09:00–10:00 AM", "Evaluation I", "Judges analyse the submitted videos. Snacks for the participants, 09:00–09:10 AM"),
          slot('Day 2', "10:00 AM–01:00 PM", "Hackathon Session II", "Refinement and updates"),
          slot('Day 2', "01:00–02:00 PM", "Lunch Break", "For the judges and shortlisted participants"),
          slot('Day 2', "02:00–03:00 PM", "Final Evaluation", "Teams present their PPT to the judges"),
          slot('Day 2', "02:45–03:15 PM", "Break", "Judges decide the prize positions"),
          slot('Day 2', "03:15–03:45 PM", "Results", "Prize distribution"),
          slot('Day 2', "03:45–04:00 PM", "Closing Ceremony", "Feedback and photo session"),
        ]),
      },
    ],
  },
];

const sponsors = {
  intro: 'Interested in sponsoring Nexora? Reach out to us!',
  contactLabel: 'Become a sponsor',
  contacts: [],
  email: 'nexora@nmit.ac.in',
  tiers: [],
  list: [],
  documents: [],
};

const faqs = withIds('faq', [
  {
    question: "What is Vibe Coding?",
    answer: "Vibe Coding is a philosophy that blends creativity, collaboration, and fun into the coding process. It's about building cool projects together in a relaxed, energetic environment — no stress, just vibes."
  },
  {
    question: "Who can join Nexora?",
    answer: "Everyone! Nexora is open to all NMIT students regardless of branch, year, or skill level. Whether you've never written a line of code or you're a seasoned developer, you're welcome here."
  },
  {
    question: "Do I need prior coding experience?",
    answer: "Not at all. We have workshops and mentoring sessions designed for absolute beginners. You'll learn by building real projects alongside experienced peers."
  },
  {
    question: "How is Nexora different from other clubs?",
    answer: "We focus on the experience, not just the output. Our events are designed to be fun, inclusive, and hands-on. We value vibes as much as we value code quality."
  },
  {
    question: "How does recruitment work?",
    answer: "Recruitment opens periodically. You'll fill out a form, participate in a casual interaction round, and show us your enthusiasm. No competitive coding tests — we want to see your passion."
  }
]);

export function seed() {
  const sections = structuredClone({ settings, home: { eventsAfter: 'gallery', order: [] }, people, structure, teams, gallery, events, posts: [], sponsors, faqs });
  return {
    ...sections,
    revisions: Object.fromEntries(Object.keys(sections).map((name) => [name, 1])),
    updatedAt: new Date().toISOString(),
  };
}
