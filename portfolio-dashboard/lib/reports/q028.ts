import { getPortfolio } from "./shared";
import type { ReportFindings } from "./types";

export interface GovernedTool {
  id: string;
  name: string;
  department: string;
  departments: string[];
  vendor: string;
  status: string;
  category: string;
}

export interface Q028Data {
  governedTools: GovernedTool[];
  totalGoverned: number;
  departmentsCovered: string[];
  vendorsCovered: string[];
  categoriesCovered: string[];
  shadowRiskAssessment: string;
}

export function analyzeQ028(): Q028Data {
  const p = getPortfolio();

  const governedTools: GovernedTool[] = p.initiatives.map((init) => ({
    id: init.id,
    name: init.name,
    department: init.department,
    departments: init.departments || [init.department],
    vendor: init.vendor,
    status: init.status,
    category: init.category,
  }));

  const departmentsCovered = [
    ...new Set(governedTools.flatMap((t) => t.departments)),
  ].sort();
  const vendorsCovered = [...new Set(governedTools.map((t) => t.vendor))].sort();
  const categoriesCovered = [
    ...new Set(governedTools.map((t) => t.category)),
  ].sort();

  const shadowRiskAssessment =
    "Structured portfolio data does not capture shadow AI usage. " +
    "Common shadow AI vectors in healthcare include: ChatGPT/Claude for clinical note drafting, " +
    "personal AI assistants for scheduling, unauthorized image analysis tools, " +
    "and department-purchased AI add-ons not registered with IT. " +
    "Recommend a formal shadow AI audit covering all clinical and administrative departments.";

  return {
    governedTools,
    totalGoverned: governedTools.length,
    departmentsCovered,
    vendorsCovered,
    categoriesCovered,
    shadowRiskAssessment,
  };
}

export function getQ028Findings(): ReportFindings<Q028Data> {
  const data = analyzeQ028();

  const headline = `${data.totalGoverned} AI tools under governance across ${data.departmentsCovered.length} departments — shadow AI risk cannot be assessed from portfolio data alone`;

  const keyFindings = [
    {
      text: `${data.totalGoverned} initiatives formally tracked across ${data.categoriesCovered.length} categories`,
      severity: "positive" as const,
    },
    {
      text: "Shadow AI usage (ChatGPT, unauthorized tools) is not captured in structured data — formal audit recommended",
      severity: "warning" as const,
    },
    {
      text: `${data.vendorsCovered.length} approved vendors under governance; any AI tools outside this list represent shadow risk`,
      severity: "neutral" as const,
    },
  ];

  return { questionId: "q-028", headline, keyFindings, data };
}
