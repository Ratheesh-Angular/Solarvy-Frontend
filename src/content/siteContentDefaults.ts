export type SiteContentTag =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "p"
  | "span"
  | "small"
  | "button"
  | "link"
  | "label";

export type SiteContentField = {
  key: string;
  section: string;
  tag: SiteContentTag;
  label: string;
  /** Original text. Use "\n" where the page renders a <br />. */
  default: string;
};

export type SiteContentPageDef = {
  page: string;
  title: string;
  fields: SiteContentField[];
};

const HOME_FIELDS: SiteContentField[] = [
  // Hero
  {
    key: "hero.title",
    section: "Hero",
    tag: "h1",
    label: "Main title",
    default: "Find The Right Solar And\nBackup Power System For Your Building",
  },
  {
    key: "hero.description",
    section: "Hero",
    tag: "p",
    label: "Description",
    default:
      "Solarvy helps homes and businesses estimate solar size, battery storage, diesel reduction, savings, and payback before speaking to installers or committing money.",
  },
  {
    key: "hero.primaryButton",
    section: "Hero",
    tag: "button",
    label: "Primary button",
    default: "Start Free Assessment",
  },
  {
    key: "hero.sampleLink",
    section: "Hero",
    tag: "link",
    label: "Sample result link",
    default: "See Sample Result",
  },
  {
    key: "hero.note",
    section: "Hero",
    tag: "small",
    label: "Note below buttons",
    default: "About 2 minutes · 100% free · No obligation",
  },

  // Quick Assessment Preview
  {
    key: "preview.title",
    section: "Quick Assessment Preview",
    tag: "h2",
    label: "Card title",
    default: "Quick Assessment Preview",
  },

  // How Solarvy Works
  {
    key: "how.title",
    section: "How Solarvy Works",
    tag: "h2",
    label: "Section title",
    default: "How Solarvy Works",
  },
  {
    key: "how.subtitle",
    section: "How Solarvy Works",
    tag: "p",
    label: "Section subtitle",
    default:
      "A simple energy decision workflow built around problem-solving, not just calculations.",
  },
  {
    key: "how.step1.title",
    section: "How Solarvy Works",
    tag: "h4",
    label: "Step 1 title",
    default: "Enter your energy data",
  },
  {
    key: "how.step1.text",
    section: "How Solarvy Works",
    tag: "p",
    label: "Step 1 text",
    default:
      "Use your electricity bill, standard appliances, or custom equipment to estimate demand.",
  },
  {
    key: "how.step2.title",
    section: "How Solarvy Works",
    tag: "h4",
    label: "Step 2 title",
    default: "Solarvy analyses your energy profile",
  },
  {
    key: "how.step2.text",
    section: "How Solarvy Works",
    tag: "p",
    label: "Step 2 text",
    default:
      "Estimate solar size, battery storage, hybrid setup, and likely value drivers.",
  },
  {
    key: "how.step3.title",
    section: "How Solarvy Works",
    tag: "h4",
    label: "Step 3 title",
    default: "Get your recommendation",
  },
  {
    key: "how.step3.text",
    section: "How Solarvy Works",
    tag: "p",
    label: "Step 3 text",
    default:
      "View system sizing, savings, payback, downloadable report, and next-step options.",
  },

  // See A Sample Energy Assessment
  {
    key: "sample.title",
    section: "Sample Energy Assessment",
    tag: "h2",
    label: "Section title",
    default: "See A Sample Energy Assessment",
  },
  {
    key: "sample.subtitle",
    section: "Sample Energy Assessment",
    tag: "p",
    label: "Section subtitle",
    default:
      "A simple energy decision workflow built around\nproblem-solving, not just calculations.",
  },
  {
    key: "sample.row.location",
    section: "Sample Energy Assessment",
    tag: "span",
    label: "Row label 1",
    default: "Location",
  },
  {
    key: "sample.row.propertyType",
    section: "Sample Energy Assessment",
    tag: "span",
    label: "Row label 2",
    default: "Property type",
  },
  {
    key: "sample.row.objective",
    section: "Sample Energy Assessment",
    tag: "span",
    label: "Row label 3",
    default: "Objective",
  },
  {
    key: "sample.row.systemType",
    section: "Sample Energy Assessment",
    tag: "span",
    label: "Row label 4",
    default: "System type",
  },
  {
    key: "sample.card.solar.label",
    section: "Sample Energy Assessment",
    tag: "small",
    label: "Card 1 label",
    default: "Solar PV",
  },
  {
    key: "sample.card.solar.caption",
    section: "Sample Energy Assessment",
    tag: "p",
    label: "Card 1 caption",
    default: "Indicative size",
  },
  {
    key: "sample.card.battery.label",
    section: "Sample Energy Assessment",
    tag: "small",
    label: "Card 2 label",
    default: "Battery",
  },
  {
    key: "sample.card.battery.caption",
    section: "Sample Energy Assessment",
    tag: "p",
    label: "Card 2 caption",
    default: "Backup storage",
  },
  {
    key: "sample.card.savings.label",
    section: "Sample Energy Assessment",
    tag: "small",
    label: "Card 3 label",
    default: "Annual savings",
  },
  {
    key: "sample.card.savings.caption",
    section: "Sample Energy Assessment",
    tag: "p",
    label: "Card 3 caption",
    default: "Indicative",
  },
  {
    key: "sample.card.payback.label",
    section: "Sample Energy Assessment",
    tag: "small",
    label: "Card 4 label",
    default: "Payback",
  },
  {
    key: "sample.card.payback.caption",
    section: "Sample Energy Assessment",
    tag: "p",
    label: "Card 4 caption",
    default: "Simple payback",
  },

  // Built for real use cases
  {
    key: "useCases.title",
    section: "Built For Real Use Cases",
    tag: "h2",
    label: "Section title",
    default: "Built for real use cases",
  },
  {
    key: "useCases.homes.title",
    section: "Built For Real Use Cases",
    tag: "h4",
    label: "Card 1 title",
    default: "Homes",
  },
  {
    key: "useCases.homes.text",
    section: "Built For Real Use Cases",
    tag: "p",
    label: "Card 1 text",
    default:
      "Backup planning, appliance-based load estimation, and residential system sizing.",
  },
  {
    key: "useCases.hospitals.title",
    section: "Built For Real Use Cases",
    tag: "h4",
    label: "Card 2 title",
    default: "Hospitals",
  },
  {
    key: "useCases.hospitals.text",
    section: "Built For Real Use Cases",
    tag: "p",
    label: "Card 2 text",
    default:
      "Critical load planning, resilience, and structured backup recommendations.",
  },
  {
    key: "useCases.factories.title",
    section: "Built For Real Use Cases",
    tag: "h4",
    label: "Card 3 title",
    default: "Factories",
  },
  {
    key: "useCases.factories.text",
    section: "Built For Real Use Cases",
    tag: "p",
    label: "Card 3 text",
    default:
      "Commercial and industrial energy sizing for larger, more valuable projects.",
  },

  // Start With A Simple Assessment
  {
    key: "cta.title",
    section: "Start With A Simple Assessment",
    tag: "h2",
    label: "Card title",
    default: "Start With A Simple Assessment",
  },
  {
    key: "cta.text",
    section: "Start With A Simple Assessment",
    tag: "p",
    label: "Card text",
    default:
      "Estimate the solar, battery, and hybrid system suited to your building, then download a structured report or request installer quotes.",
  },
  {
    key: "cta.button",
    section: "Start With A Simple Assessment",
    tag: "button",
    label: "Button",
    default: "Start Assessment",
  },
  {
    key: "cta.link",
    section: "Start With A Simple Assessment",
    tag: "link",
    label: "Sample result link",
    default: "See Sample Result",
  },
];

const ASSESSMENT_FIELDS: SiteContentField[] = [
  // Step 1
  {
    key: "building.title",
    section: "Step 1 - Building Information",
    tag: "h5",
    label: "Step title",
    default: "Building Information",
  },
  {
    key: "building.subtitle",
    section: "Step 1 - Building Information",
    tag: "p",
    label: "Step subtitle",
    default: "Tell us about your property so we can tailor the assessment.",
  },

  // Template picker
  {
    key: "template.title",
    section: "Template Picker",
    tag: "h6",
    label: "Picker title (Excel value is shown until edited)",
    default: "Templates",
  },
  {
    key: "template.subtitle",
    section: "Template Picker",
    tag: "p",
    label: "Picker subtitle (property name is added after it)",
    default: "Choose the closest match for",
  },

  // Step 2
  {
    key: "power.title",
    section: "Step 2 - Current Power Setup",
    tag: "h5",
    label: "Step title",
    default: "Current Power Setup",
  },
  {
    key: "power.subtitle",
    section: "Step 2 - Current Power Setup",
    tag: "p",
    label: "Step subtitle",
    default: "This helps us understand your current energy infrastructure.",
  },

  // Step 3
  {
    key: "inputMethod.title",
    section: "Step 3 - Choose Input Method",
    tag: "h5",
    label: "Step title",
    default: "Choose Input Method",
  },
  {
    key: "inputMethod.subtitle",
    section: "Step 3 - Choose Input Method",
    tag: "p",
    label: "Step subtitle",
    default: "Pick the easiest path - no need to know technical values.",
  },

  // Step 4 - Appliance Calculator
  {
    key: "appliance.title",
    section: "Step 4 - Appliance Calculator",
    tag: "h5",
    label: "Step title",
    default: "Appliance Calculator",
  },
  {
    key: "appliance.subtitle",
    section: "Step 4 - Appliance Calculator",
    tag: "p",
    label: "Step subtitle",
    default:
      "Add your typical appliances to estimate your daily energy use. This is the easiest way if you don't know your kWh.",
  },

  // Step 4 - AI bill assist
  {
    key: "billAi.title",
    section: "Step 4 - AI Bill Assist",
    tag: "h5",
    label: "Panel title",
    default: "AI bill assist",
  },
  {
    key: "billAi.badge",
    section: "Step 4 - AI Bill Assist",
    tag: "span",
    label: "Badge",
    default: "AI",
  },
  {
    key: "billAi.description",
    section: "Step 4 - AI Bill Assist",
    tag: "p",
    label: "Panel description",
    default:
      "Upload a bill image or PDF. AI reads it and pre-fills your monthly usage, spend, and tariff below.",
  },
  {
    key: "billAi.helper",
    section: "Step 4 - AI Bill Assist",
    tag: "p",
    label: "Helper text under the button",
    default: "AI extracts monthly usage, spend, and tariff",
  },

  // Step 4 - Custom Equipment
  {
    key: "custom.title",
    section: "Step 4 - Custom Equipment",
    tag: "h5",
    label: "Step title",
    default: "Custom Equipment",
  },
  {
    key: "custom.subtitle",
    section: "Step 4 - Custom Equipment",
    tag: "p",
    label: "Step subtitle",
    default: "Upload information to match custom equipment.",
  },

  // Step 5
  {
    key: "siteGoal.title",
    section: "Step 5 - Site and Goal Inputs",
    tag: "h5",
    label: "Step title",
    default: "Site and Goal Inputs",
  },
  {
    key: "siteGoal.subtitle",
    section: "Step 5 - Site and Goal Inputs",
    tag: "p",
    label: "Step subtitle",
    default:
      "These details improve the recommendation without overwhelming you",
  },
  {
    key: "siteGoal.objectiveLabel",
    section: "Step 5 - Site and Goal Inputs",
    tag: "p",
    label: "Main objective label",
    default: "Main Objective",
  },

  // Right panel progress steps
  {
    key: "progress.step1",
    section: "Right Panel - Progress Steps",
    tag: "span",
    label: "Step 1 label",
    default: "Building & energy context",
  },
  {
    key: "progress.step2",
    section: "Right Panel - Progress Steps",
    tag: "span",
    label: "Step 2 label",
    default: "Load estimate from bill or appliances",
  },
  {
    key: "progress.step3",
    section: "Right Panel - Progress Steps",
    tag: "span",
    label: "Step 3 label",
    default: "System size & savings recommendation",
  },

  // Live summary
  {
    key: "summary.title",
    section: "Right Panel - Live Summary",
    tag: "span",
    label: "Summary title",
    default: "Live summary panel",
  },
  {
    key: "summary.description",
    section: "Right Panel - Live Summary",
    tag: "p",
    label: "Summary description",
    default:
      "Solarvy updates your estimated energy and system size in real time as you enter information. These values form the basis for your solar, battery, and hybrid recommendations.",
  },
];

const rf = (
  key: string,
  section: string,
  tag: SiteContentTag,
  label: string,
  text: string,
): SiteContentField => ({ key, section, tag, label, default: text });

const RESULT_FIELDS: SiteContentField[] = [
  // Hero
  rf("hero.titleStart", "Hero Banner", "h1", "Title - first part", "Your preliminary energy"),
  rf("hero.titleHighlight", "Hero Banner", "span", "Title - highlighted part", "system recommendation"),
  rf(
    "hero.description",
    "Hero Banner",
    "p",
    "Description",
    "Based on the information entered, Solarvy estimates the most suitable solar, battery, and inverter configuration, together with indicative savings and payback.",
  ),

  // Metric cards
  rf("metric.solar.title", "Metric Cards", "small", "Solar card - title", "Recommended Solar PV"),
  rf("metric.solar.caption", "Metric Cards", "small", "Solar card - caption", "Indicative roof size"),
  rf("metric.solar.status", "Metric Cards", "small", "Solar card - status", "● PV sizing complete"),
  rf("metric.battery.title", "Metric Cards", "small", "Battery card - title", "Recommended Battery"),
  rf("metric.battery.caption", "Metric Cards", "small", "Battery card - caption", "Sized for backup target"),
  rf("metric.battery.status", "Metric Cards", "small", "Battery card - status", "● Battery sizing complete"),
  rf("metric.inverter.title", "Metric Cards", "small", "Inverter card - title", "Recommended Inverter"),
  rf("metric.inverter.caption", "Metric Cards", "small", "Inverter card - caption", "Peak load protected"),
  rf("metric.inverter.status", "Metric Cards", "small", "Inverter card - status", "● Inverter sizing complete"),

  // Financial summary
  rf("financial.title", "Financial Summary", "h5", "Card title", "Financial Summary"),
  rf(
    "financial.subtitle",
    "Financial Summary",
    "p",
    "Card subtitle",
    "Understand the commercial side quickly, without technical jargon.",
  ),
  rf("financial.row.cost", "Financial Summary", "span", "Row 1 label", "Estimated system cost"),
  rf("financial.row.gross", "Financial Summary", "span", "Row 2 label", "Gross annual savings"),
  rf("financial.row.om", "Financial Summary", "span", "Row 3 label", "Annual O&M allowance"),
  rf("financial.row.net", "Financial Summary", "span", "Row 4 label", "Net annual savings"),
  rf("financial.row.payback", "Financial Summary", "span", "Row 5 label", "Simple payback"),

  // Energy mix
  rf("mix.title", "Your Energy Mix", "h5", "Card title", "Your Energy Mix"),
  rf(
    "mix.subtitle",
    "Your Energy Mix",
    "p",
    "Card subtitle",
    "This shows how solar, grid, and generator power work together to supply your energy.",
  ),
  rf("mix.solar", "Your Energy Mix", "span", "Bar 1 label", "Solar share"),
  rf("mix.grid", "Your Energy Mix", "span", "Bar 2 label", "Grid offset"),
  rf("mix.diesel", "Your Energy Mix", "span", "Bar 3 label", "Diesel reduction"),

  // Quick snapshot
  rf("snapshot.title", "Quick Snapshot", "h6", "Card title", "Quick Snapshot"),
  rf("snapshot.subtitle", "Quick Snapshot", "p", "Card subtitle", "Your assessment at a glance."),
  rf("snapshot.stat.savings", "Quick Snapshot", "small", "Stat 1 label", "ANNUAL SAVINGS"),
  rf("snapshot.stat.payback", "Quick Snapshot", "small", "Stat 2 label", "PAYBACK"),
  rf("snapshot.stat.diesel", "Quick Snapshot", "small", "Stat 3 label", "DIESEL SAVED"),
  rf("snapshot.stat.class", "Quick Snapshot", "small", "Stat 4 label", "SYSTEM CLASS"),
  rf("snapshot.meaning", "Quick Snapshot", "h6", "\"What this means\" heading", "What this means"),

  // Compare table
  rf("compare.title", "Compare Your Power Options", "h5", "Card title", "Compare Your Power Options"),
  rf(
    "compare.subtitle",
    "Compare Your Power Options",
    "p",
    "Card subtitle",
    "This helps you assess your options and see which one gives you the best results.",
  ),
  rf("compare.col.option", "Compare Your Power Options", "span", "Column 1 header", "POWER OPTION"),
  rf("compare.col.cost", "Compare Your Power Options", "span", "Column 2 header", "ANNUAL COST"),
  rf("compare.col.reliability", "Compare Your Power Options", "span", "Column 3 header", "RELIABILITY"),
  rf("compare.col.diesel", "Compare Your Power Options", "span", "Column 4 header", "DIESEL USE"),
  rf("compare.col.payback", "Compare Your Power Options", "span", "Column 5 header", "PAYBACK"),
  rf("compare.badge", "Compare Your Power Options", "span", "Recommended badge", "Recommended"),

  // Recommendation
  rf("recommendation.title", "SolarVy Recommendation", "h6", "Card title", "SolarVy Recommendation"),

  // Take your project forward
  rf("forward.title", "Take Your Project Forward", "h5", "Section title", "Take Your Project Forward"),
  rf(
    "forward.subtitle",
    "Take Your Project Forward",
    "p",
    "Section subtitle",
    "Your assessment is complete. Choose the next step that fits you.",
  ),
  rf("forward.financing.title", "Take Your Project Forward", "h6", "Card 1 title", "Explore Financing"),
  rf(
    "forward.financing.desc",
    "Take Your Project Forward",
    "p",
    "Card 1 description",
    "See potential ways to fund your recommended energy system.",
  ),
  rf("forward.financing.link", "Take Your Project Forward", "link", "Card 1 link", "Explore financing"),
  rf("forward.installers.title", "Take Your Project Forward", "h6", "Card 2 title", "Find Installers"),
  rf(
    "forward.installers.desc",
    "Take Your Project Forward",
    "p",
    "Card 2 description",
    "View installers matched to your location, project type and system requirements.",
  ),
  rf("forward.installers.link", "Take Your Project Forward", "link", "Card 2 link", "View matches"),
  rf("forward.quote.title", "Take Your Project Forward", "h6", "Card 3 title", "Review a Quote"),
  rf(
    "forward.quote.desc",
    "Take Your Project Forward",
    "p",
    "Card 3 description",
    "Already have a quotation? Upload it and compare it with your SolarVy assessment.",
  ),
  rf("forward.quote.link", "Take Your Project Forward", "link", "Card 3 link", "Upload quote"),
  rf("forward.expert.title", "Take Your Project Forward", "h6", "Card 4 title", "Independent Expert Review"),
  rf(
    "forward.expert.desc",
    "Take Your Project Forward",
    "p",
    "Card 4 description",
    "Get a deeper technical and commercial review before committing to an investment.",
  ),
  rf("forward.expert.link", "Take Your Project Forward", "link", "Card 4 link", "Get expert review"),
  rf("forward.download", "Take Your Project Forward", "button", "Download button", "Download Free Report"),
  rf("forward.back", "Take Your Project Forward", "link", "Back link", "Back to Assessment"),
  rf("forward.noteLabel", "Take Your Project Forward", "span", "\"Important note:\" label", "Important note:"),
];

export const SITE_CONTENT_PAGES: Record<string, SiteContentPageDef> = {
  result: {
    page: "result",
    title: "Assessment Result Page",
    fields: RESULT_FIELDS,
  },
  home: { page: "home", title: "Home Page", fields: HOME_FIELDS },
  assessment: {
    page: "assessment",
    title: "Start Assessment Page",
    fields: ASSESSMENT_FIELDS,
  },
};

export function getSiteContentDefaults(page: string): Record<string, string> {
  const fields = SITE_CONTENT_PAGES[page]?.fields ?? [];
  const defaults: Record<string, string> = {};
  for (const field of fields) defaults[field.key] = field.default;
  return defaults;
}
