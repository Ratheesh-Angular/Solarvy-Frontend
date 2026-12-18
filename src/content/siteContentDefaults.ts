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

export const SITE_CONTENT_PAGES: Record<string, SiteContentPageDef> = {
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
