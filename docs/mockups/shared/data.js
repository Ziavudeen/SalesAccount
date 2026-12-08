// Sample data shared by the three mockups. It follows SMP-3 in docs/spec.md,
// with today as Wednesday, December 9, 2026.
window.MOCK = {
  todayLong: 'Wednesday, December 9',
  monthName: 'December',
  year: 2026,
  target: 60000,
  thisMonth: { rev: 41500, won: 2, daysLeft: 23 },

  // The last 12 months, oldest first. December is the month so far.
  months: [
    { m: 'Jan', rev: 72000, won: 2, lost: 1 },
    { m: 'Feb', rev: 38500, won: 1, lost: 0 },
    { m: 'Mar', rev: 84000, won: 2, lost: 1 },
    { m: 'Apr', rev: 51000, won: 1, lost: 1 },
    { m: 'May', rev: 96500, won: 2, lost: 0 },
    { m: 'Jun', rev: 27000, won: 1, lost: 1 },
    { m: 'Jul', rev: 66000, won: 1, lost: 0 },
    { m: 'Aug', rev: 58000, won: 2, lost: 1 },
    { m: 'Sep', rev: 112000, won: 1, lost: 0 },
    { m: 'Oct', rev: 0, won: 0, lost: 1 },
    { m: 'Nov', rev: 73000, won: 1, lost: 1 },
    { m: 'Dec', rev: 41500, won: 2, lost: 1, partial: true },
  ],

  // color: the brand color. chart: the shade used for chart marks.
  // strong: text on light backgrounds. tint: badge and highlight backgrounds.
  stages: [
    { id: 'new', name: 'New', prob: 10, color: '#06D6A0', chart: '#06D6A0', strong: '#037A5C', tint: '#D9F8EF' },
    { id: 'qualified', name: 'Qualified', prob: 25, color: '#FFC145', chart: '#FFC145', strong: '#8A5A00', tint: '#FFF5DF' },
    { id: 'proposal', name: 'Proposal', prob: 50, color: '#F78C6B', chart: '#EE7752', strong: '#B4471F', tint: '#FEEDE8' },
    { id: 'negotiation', name: 'Negotiation', prob: 75, color: '#118AB2', chart: '#118AB2', strong: '#0B6E8F', tint: '#DBEEF4' },
    { id: 'won', name: 'Won', prob: 100, closed: true, color: '#073B4C', chart: '#073B4C', strong: '#073B4C', tint: '#E1E9EC' },
    { id: 'lost', name: 'Lost', prob: 0, closed: true, color: '#CDD8DB', chart: '#A9BCC2', strong: '#4A6B77', tint: '#E9EEF0' },
  ],

  // The board: open deals, and deals won or lost in the last 30 days, in column order.
  board: {
    new: [
      { name: 'Starter plan, 10 seats', org: 'Saltmarsh Foods', value: 12000, close: 'Dec 1', late: true, who: 'Jonah Mills' },
      { name: 'Growth plan, 25 seats', org: 'Orchard Lane Clinics', value: 36000, close: 'Feb 12, 2027', who: 'Hannah Cole' },
      { name: 'Implementation package', org: 'Cobalt Freight', value: 28500, close: 'Feb 26, 2027', who: 'Victor Ruiz' },
      { name: 'Enterprise plan pilot', org: 'Ironbridge Capital', value: 64000, close: 'Mar 18, 2027', who: 'Elena Petrova' },
      { name: 'Team plan, 30 seats', org: 'Westbrook Hotels', value: 41500, close: 'Mar 31, 2027', who: 'Sam Adeyemi' },
    ],
    qualified: [
      { name: 'Growth plan, 20 seats', org: 'Juniper Dental Group', value: 24000, close: 'Jan 15, 2027', who: 'Chloe Martin' },
      { name: 'Annual subscription', org: 'Fernhill Schools', value: 18500, close: 'Dec 4', late: true, who: 'Maya Brooks' },
      { name: 'Data migration project', org: 'Tidewell Insurance', value: 55000, close: 'Feb 5, 2027', who: 'Ben Carter' },
      { name: 'Enterprise upgrade', org: 'Granite Peak Engineering', value: 72000, close: 'Feb 20, 2027', who: 'Leo Grant' },
      { name: 'Team plan, 15 seats', org: 'Silverleaf Property', value: 20500, close: 'Jan 22, 2027', who: 'Nadia Haddad' },
      { name: 'Implementation package', org: 'Brightwater Retail Group', value: 51000, close: 'Mar 6, 2027', who: 'Grace Lin' },
    ],
    proposal: [
      { name: 'Enterprise upgrade', org: 'Atlas Ridge Financial', value: 96000, close: 'Jan 8, 2027', who: 'Priya Raman' },
      { name: 'Implementation package', org: 'Kestrel Manufacturing', value: 34500, close: 'Nov 30', late: true, who: 'Raj Patel' },
      { name: 'Growth plan, 60 seats', org: 'Meridian Health Partners', value: 72000, close: 'Dec 18', who: 'Lena Hoffmann' },
      { name: 'Annual renewal', org: 'Bluestone Legal', value: 26000, close: 'Dec 21', who: 'Dana Whitfield' },
      { name: 'Onboarding package', org: 'Greenway Hospitality', value: 40000, close: 'Jan 14, 2027', who: 'Tom Okafor' },
    ],
    negotiation: [
      { name: 'Growth plan, 40 seats', org: 'Harbor & Pine Logistics', value: 48000, close: 'Dec 18', who: 'Ana Silva' },
      { name: 'Enterprise plan, 120 seats', org: 'Copperline Construction', value: 138000, close: 'Dec 23', who: 'Marcus Feld' },
      { name: 'Platform renewal, 3 years', org: 'Northfield Academy Trust', value: 45000, close: 'Dec 7', late: true, who: 'Sofia Marin' },
      { name: 'Multi-site rollout', org: 'Saltmarsh Foods', value: 86500, close: 'Dec 31', who: 'Jonah Mills' },
      { name: 'Integration add-on', org: 'Lumen Media Studio', value: 23000, close: 'Jan 6, 2027', who: 'Owen Price' },
    ],
    won: [
      { name: 'Onboarding and data migration', org: 'Lumen Media Studio', value: 15500, close: 'Dec 8', who: 'Owen Price' },
      { name: 'Growth plan, 30 seats', org: 'Brightwater Retail Group', value: 26000, close: 'Dec 3', who: 'Grace Lin' },
      { name: 'Enterprise plan, 80 seats', org: 'Meridian Health Partners', value: 73000, close: 'Nov 24', who: 'Lena Hoffmann' },
    ],
    lost: [
      { name: 'Team plan, 15 seats', org: 'Northfield Academy Trust', value: 22500, close: 'Dec 2', who: 'Sofia Marin' },
      { name: 'Growth plan, 35 seats', org: 'Cobalt Freight', value: 38000, close: 'Nov 19', who: 'Victor Ruiz' },
    ],
  },

  // Deals open or closed in the last 12 months that reached each stage.
  funnel: [
    { stage: 'new', count: 45, value: 2063500 },
    { stage: 'qualified', count: 38, value: 1840500 },
    { stage: 'proposal', count: 30, value: 1536500 },
    { stage: 'negotiation', count: 22, value: 1140000 },
    { stage: 'won', count: 16, value: 719500 },
  ],
  funnelLost: { count: 8, value: 312000 },

  followUps: {
    overdue: [
      { type: 'call', text: 'Chase the signed order form', record: 'Implementation package', org: 'Kestrel Manufacturing', due: '6 days overdue' },
      { type: 'email', text: 'Send answers to the security questionnaire', record: 'Growth plan, 60 seats', org: 'Meridian Health Partners', due: '4 days overdue' },
      { type: 'note', text: 'Check whether the board approved the budget', record: 'Priya Raman', contact: true, org: 'Atlas Ridge Financial', due: '2 days overdue' },
      { type: 'call', text: 'Book the onboarding kickoff', record: 'Onboarding and data migration', org: 'Lumen Media Studio', due: '1 day overdue' },
    ],
    today: [
      { type: 'call', text: 'Walk through the revised quote for 40 seats', record: 'Growth plan, 40 seats', org: 'Harbor & Pine Logistics', due: 'Due today' },
      { type: 'email', text: 'Send renewal terms and the updated price list', record: 'Annual renewal', org: 'Bluestone Legal', due: 'Due today' },
      { type: 'call', text: 'Confirm the decision date with procurement', record: 'Marcus Feld', contact: true, org: 'Copperline Construction', due: 'Due today' },
    ],
    upcoming: [
      { type: 'email', text: 'Share two customer references in healthcare', record: 'Hannah Cole', contact: true, org: 'Orchard Lane Clinics', due: 'Thu, Dec 10' },
      { type: 'call', text: 'Demo the reporting module to the finance team', record: 'Enterprise upgrade', org: 'Atlas Ridge Financial', due: 'Fri, Dec 11' },
      { type: 'note', text: 'Prepare the 3-year renewal proposal', record: 'Platform renewal, 3 years', org: 'Northfield Academy Trust', due: 'Mon, Dec 14' },
      { type: 'call', text: 'Intro call with the new IT director', record: 'Leo Grant', contact: true, org: 'Granite Peak Engineering', due: 'Tue, Dec 15' },
      { type: 'email', text: 'Send the implementation timeline', record: 'Multi-site rollout', org: 'Saltmarsh Foods', due: 'Thu, Dec 17' },
      { type: 'call', text: "Check in after the pilot's first month", record: 'Elena Petrova', contact: true, org: 'Ironbridge Capital', due: 'Tue, Dec 22' },
    ],
  },

  recent: [
    { type: 'stage', text: 'Growth plan, 40 seats moved from Proposal to Negotiation', org: 'Harbor & Pine Logistics', when: '25 min ago' },
    { type: 'call', text: 'Pricing for 40 seats is fine. Wants a revised quote by Friday.', record: 'Growth plan, 40 seats', org: 'Harbor & Pine Logistics', when: '1 hour ago' },
    { type: 'email', text: 'Sent the data migration plan to Tom Okafor', record: 'Onboarding package', org: 'Greenway Hospitality', when: '3 hours ago' },
    { type: 'stage', text: 'Onboarding and data migration moved from Negotiation to Won', org: 'Lumen Media Studio', when: 'Yesterday' },
    { type: 'note', text: 'Legal review finished on their side. Waiting on signature.', record: 'Enterprise plan, 120 seats', org: 'Copperline Construction', when: 'Yesterday' },
    { type: 'stage', text: 'Enterprise upgrade moved from Qualified to Proposal', org: 'Atlas Ridge Financial', when: 'Yesterday' },
    { type: 'call', text: 'Asked for SSO details before procurement signs off', record: 'Lena Hoffmann', org: 'Meridian Health Partners', when: 'Dec 7' },
    { type: 'email', text: 'Sent the 3-year renewal pricing', record: 'Sofia Marin', org: 'Northfield Academy Trust', when: 'Dec 7' },
    { type: 'note', text: 'New lead from the logistics webinar. About 120 staff.', record: 'Victor Ruiz', org: 'Cobalt Freight', when: 'Dec 4' },
    { type: 'stage', text: 'Team plan, 15 seats moved from Negotiation to Lost', org: 'Northfield Academy Trust', when: 'Dec 2' },
  ],
};
