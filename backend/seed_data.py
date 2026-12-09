"""Hand-written lists for the sample data: a small B2B software company that
sells subscriptions and implementation work (SMP-2). The companies and people
are made up, and every email and website uses the reserved `.example` domain.
"""

# name, industry, website, notes (or None)
ORGANIZATIONS: list[tuple[str, str, str, str | None]] = [
    ("Harbor & Pine Logistics", "Logistics", "harborpine.example",
     "Regional freight and warehousing across the Northeast. Runs three depots and wants one view of its customer accounts."),
    ("Meridian Health Partners", "Healthcare", "meridianhealth.example",
     "Group of outpatient clinics. Security review is strict: expect a questionnaire before any contract."),
    ("Kestrel Manufacturing", "Manufacturing", "kestrelmfg.example",
     "Makes industrial pumps. Sales team of about 30, currently on spreadsheets."),
    ("Atlas Ridge Financial", "Financial services", "atlasridge.example", None),
    ("Lumen Media Studio", "Media", "lumenmedia.example",
     "Creative agency. Signed in the spring; good reference customer."),
    ("Greenway Hospitality", "Hospitality", "greenwayhospitality.example", None),
    ("Copperline Construction", "Construction", "copperline.example",
     "Commercial builder. Procurement signs off anything over $50,000."),
    ("Northfield Academy Trust", "Education", "northfieldacademy.example",
     "Trust of four schools. Budget year starts in September."),
    ("Saltmarsh Foods", "Food and beverage", "saltmarshfoods.example", None),
    ("Orchard Lane Clinics", "Healthcare", "orchardlane.example", None),
    ("Cobalt Freight", "Logistics", "cobaltfreight.example",
     "Fast-growing courier business. Interested in the reporting add-on."),
    ("Ironbridge Capital", "Financial services", "ironbridgecapital.example", None),
    ("Westbrook Hotels", "Hospitality", "westbrookhotels.example",
     "Six boutique hotels. Decision maker is the group COO."),
    ("Juniper Dental Group", "Healthcare", "juniperdental.example", None),
    ("Fernhill Schools", "Education", "fernhillschools.example", None),
    ("Tidewell Insurance", "Financial services", "tidewell.example",
     "Broker network. Long sales cycles; legal reviews every contract."),
    ("Granite Peak Engineering", "Professional services", "granitepeak.example", None),
    ("Silverleaf Property", "Real estate", "silverleafproperty.example", None),
    ("Bluestone Legal", "Professional services", "bluestonelegal.example",
     "Law firm of 60 people. Renewal comes up every January."),
    ("Brightwater Retail Group", "Retail", "brightwaterretail.example", None),
]

FIRST_NAMES = [
    "Ana", "Tom", "Priya", "Lena", "Sofia", "Victor", "Hannah", "Marcus", "Leo", "Elena",
    "Jonah", "Grace", "Omar", "Chloe", "Daniel", "Mei", "Rafael", "Nadia", "Samuel", "Julia",
    "Kwame", "Isabel", "Ethan", "Amara", "Lucas", "Freya", "Mateo", "Zara", "Owen", "Ingrid",
    "Ravi", "Clara", "Felix", "Yara", "Hugo", "Aisha", "Nathan", "Lucia", "Theo", "Maya",
    "Adrian", "Rosa", "Caleb", "Nina", "Joel", "Sara", "Diego", "Tessa", "Imran", "Eva",
    "Patrick", "Lina", "Simon", "Alice", "Martin", "Helen", "Kenji", "Olivia", "Bruno", "Fatima",
]

LAST_NAMES = [
    "Silva", "Okafor", "Raman", "Hoffmann", "Marin", "Ruiz", "Cole", "Feld", "Grant", "Petrova",
    "Mills", "Whitaker", "Haddad", "Bennett", "Novak", "Chen", "Costa", "Karimi", "Adeyemi", "Lindqvist",
    "Mensah", "Ortega", "Walsh", "Nwosu", "Fischer", "Andersen", "Romero", "Malik", "Price", "Berg",
    "Patel", "Dubois", "Keller", "Saleh", "Moreau", "Rahman", "Brooks", "Ferreira", "Hughes", "Tanaka",
    "Morgan", "Delgado", "Foster", "Ivanova", "Larsen", "Abbott", "Vargas", "Quinn", "Siddiqui", "Lang",
    "Doyle", "Jansen", "Byrne", "Moss", "Kowalski", "Reyes", "Sato", "Hart", "Lopes", "Aziz",
]

JOB_TITLES = [
    "Head of Operations", "IT Director", "Chief Financial Officer", "Procurement Manager",
    "VP of Sales", "Operations Manager", "Chief Operating Officer", "Finance Director",
    "Practice Manager", "Head of IT", "Chief Technology Officer", "Office Manager",
    "Sales Operations Lead", "Systems Administrator", "Managing Partner", "General Manager",
    "Head of Customer Success", "HR Director", "Commercial Director", "Business Analyst",
]

# name, smallest value, largest value. "{n}" is a seat count.
DEAL_NAMES: list[tuple[str, int, int]] = [
    ("Starter plan, {n} seats", 5_000, 15_000),
    ("Team plan, {n} seats", 12_000, 35_000),
    ("Growth plan, {n} seats", 25_000, 70_000),
    ("Enterprise plan, {n} seats", 70_000, 150_000),
    ("Implementation package", 8_000, 40_000),
    ("Onboarding and data migration", 10_000, 45_000),
    ("Annual renewal", 10_000, 80_000),
    ("Annual subscription", 10_000, 60_000),
    ("Platform renewal, 3 years", 40_000, 150_000),
    ("Multi-site rollout", 50_000, 150_000),
    ("Data migration project", 15_000, 60_000),
    ("Enterprise upgrade", 40_000, 120_000),
    ("Onboarding package", 5_000, 25_000),
    ("Enterprise plan pilot", 30_000, 80_000),
    ("Reporting add-on", 5_000, 20_000),
    ("Premium support, 1 year", 8_000, 30_000),
    ("SSO and security add-on", 6_000, 25_000),
    ("Training package", 5_000, 15_000),
]

# Seats for each kind of plan: (fewest, most, step).
SEATS = {
    "Starter plan": (5, 15, 5),
    "Team plan": (15, 30, 5),
    "Growth plan": (25, 60, 5),
    "Enterprise plan": (80, 200, 20),
}

ACTIVITY_TEXTS: dict[str, list[str]] = {
    "note": [
        "Budget is approved for next quarter. Waiting on a signature from finance.",
        "They're comparing us with two other vendors. Price matters less than onboarding time.",
        "Legal review finished on their side. Waiting on signature.",
        "New lead from the logistics webinar. About 120 staff.",
        "Champion is moving to a new role in January. Need a second contact.",
        "Asked for a breakdown of implementation hours by phase.",
        "Current contract with their old provider ends in March.",
        "Wants single sign-on before rolling out to the wider team.",
        "Decision moved to the next board meeting.",
        "Happy with the pilot so far. Usage is up every week.",
        "Procurement needs three references before they can sign.",
        "Their IT team prefers an annual invoice rather than monthly.",
        "Interested in the reporting add-on once the main rollout is done.",
        "Sent over to their security team for review.",
        "Met at the trade show. Runs sales for the whole region.",
        "Renewal is likely, but they want to drop ten seats.",
    ],
    "call": [
        "Walked through pricing for the larger plan. Wants a revised quote.",
        "Pricing is fine. Wants a revised quote by Friday.",
        "Asked for SSO details before procurement signs off.",
        "Intro call. They track customers in three different spreadsheets.",
        "Demoed the pipeline board to the sales managers. Good questions on reporting.",
        "Discussed the onboarding plan and who on their side will own it.",
        "Checked in after the first month. A few questions about importing contacts.",
        "Called to confirm the decision date. Still on track for this month.",
        "Talked through the data migration and how long it takes.",
        "Left a voicemail about the renewal terms.",
        "Went through the contract changes line by line with their counsel.",
        "Quick call to agree next steps and a date for the workshop.",
    ],
    "email": [
        "Sent the data migration plan to the operations team.",
        "Sent the 3-year renewal pricing.",
        "Sent the proposal and the implementation timeline.",
        "Shared two customer case studies from their industry.",
        "Sent answers to their questions about data storage.",
        "Followed up on the open questions from the demo.",
        "Sent the order form for signature.",
        "Sent the updated price list and renewal terms.",
        "Introduced our implementation lead to their project manager.",
        "Sent a summary of the call and the agreed next steps.",
        "Sent the security documentation they asked for.",
        "Confirmed the training dates for their team.",
    ],
}

# Activities that set a follow-up, written as the task that follows.
FOLLOW_UP_TEXTS: list[tuple[str, str]] = [
    ("call", "Chase the signed order form"),
    ("email", "Send answers to the security questionnaire"),
    ("note", "Check whether the board approved the budget"),
    ("call", "Book the onboarding kickoff"),
    ("call", "Walk through the revised quote"),
    ("email", "Send renewal terms and the updated price list"),
    ("call", "Confirm the decision date with procurement"),
    ("email", "Share two customer references in their industry"),
    ("call", "Demo the reporting module to the finance team"),
    ("note", "Prepare the 3-year renewal proposal"),
    ("call", "Intro call with the new IT director"),
    ("email", "Send the implementation timeline"),
    ("call", "Check in after the pilot's first month"),
    ("email", "Send the contract redlines back to legal"),
    ("call", "Agree the rollout dates for the second site"),
    ("note", "Draft the case study with their marketing team"),
]

# Parts for the large data set's organization names.
LARGE_ORG_PREFIXES = [
    "Harbor", "Meridian", "Kestrel", "Atlas", "Lumen", "Greenway", "Copperline", "Northfield",
    "Saltmarsh", "Orchard", "Cobalt", "Ironbridge", "Westbrook", "Juniper", "Fernhill", "Tidewell",
    "Granite", "Silverleaf", "Bluestone", "Brightwater", "Redwood", "Summit", "Clearwater", "Oakmont",
    "Highland", "Riverside", "Evergreen", "Stonegate", "Pinecrest", "Lakeshore",
]
LARGE_ORG_SUFFIXES = [
    ("Logistics", "Logistics"), ("Health Partners", "Healthcare"), ("Manufacturing", "Manufacturing"),
    ("Financial", "Financial services"), ("Media", "Media"), ("Hospitality", "Hospitality"),
    ("Construction", "Construction"), ("Academy", "Education"), ("Foods", "Food and beverage"),
    ("Clinics", "Healthcare"), ("Freight", "Logistics"), ("Capital", "Financial services"),
    ("Hotels", "Hospitality"), ("Engineering", "Professional services"), ("Retail", "Retail"),
]
