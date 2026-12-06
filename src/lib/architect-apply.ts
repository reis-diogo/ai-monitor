import { getCachedAnalysis, setCachedAnalysis } from "@/lib/analysis-cache";
import { createTaskComment, updateTaskStatus } from "@/lib/clickup";
import type { AiProvider, AnalyzedActivityRecord, ArchitectPayload } from "@/lib/types";
import { APPROVED_STATUS, VALIDATE_STATUS } from "@/lib/architect-gate";

export { VALIDATE_STATUS };

export type ArchitectResultInput = {
  reasoning: string;
  nativeSolution: string;
  usesCustom: boolean;
  customJustification: string;
  assumptions: string[];
  metadataFindings: string[];
  docReferences: { title: string; url: string }[];
  devPrompt: string;
  research?: string;
  summary?: string;
  flow?: string[];
};

export async function loadExistingAnalysis(
  provider: AiProvider,
  activityId: string
): Promise<AnalyzedActivityRecord | null> {
  return getCachedAnalysis(provider, activityId);
}

export type PoResultInput = ArchitectResultInput;

export async function applyPoResult(params: {
  provider: AiProvider;
  activityId: string;
  result: PoResultInput;
  existing: AnalyzedActivityRecord;
}): Promise<{ record: AnalyzedActivityRecord; appliedStatus: string | null; statusError: string | null }> {
  const { result } = params;

  let appliedStatus: string | null = null;
  let statusError: string | null = null;

  try {
    await updateTaskStatus(params.activityId, VALIDATE_STATUS);
    appliedStatus = VALIDATE_STATUS;
  } catch (error) {
    statusError = error instanceof Error ? error.message : "Erro ao aplicar status no ClickUp.";
  }

  const payload: ArchitectPayload = {
    nativeSolution: result.nativeSolution,
    usesCustom: result.usesCustom,
    customJustification: result.customJustification,
    ambiguities: [],
    assumptions: result.assumptions,
    metadataFindings: result.metadataFindings,
    docReferences: result.docReferences,
    devPrompt: result.devPrompt,
    research: result.research ?? "",
    ...(result.summary ? { summary: result.summary } : {}),
    ...(result.flow?.length ? { flow: result.flow } : {}),
    appliedStatus,
  };

  const record: AnalyzedActivityRecord = {
    ...params.existing,
    architectureReasoning: result.reasoning,
    architecturePayload: payload,
  };

  await setCachedAnalysis(params.provider, params.activityId, record);

  return { record, appliedStatus, statusError };
}

// Etapa so de pesquisa: o P.O. respondeu tudo, mas nada tecnico foi decidido ainda.
// Daqui o card vai para validacao, onde alguem aprova a solucao antes de liberar o
// desenvolvimento. Nao gravamos nota nem devPrompt: nada tecnico foi avaliado.
export type PoResearchResultInput = Omit<
  PoResultInput,
  "devPrompt"
>;

export async function applyPoResearchResult(params: {
  provider: AiProvider;
  activityId: string;
  result: PoResearchResultInput;
  existing: AnalyzedActivityRecord;
}): Promise<{ record: AnalyzedActivityRecord; appliedStatus: string | null; statusError: string | null }> {
  const { result } = params;

  let appliedStatus: string | null = null;
  let statusError: string | null = null;

  try {
    await updateTaskStatus(params.activityId, VALIDATE_STATUS);
    appliedStatus = VALIDATE_STATUS;
  } catch (error) {
    statusError = error instanceof Error ? error.message : "Erro ao aplicar status no ClickUp.";
  }

  const payload: ArchitectPayload = {
    nativeSolution: result.nativeSolution,
    usesCustom: result.usesCustom,
    customJustification: result.customJustification,
    ambiguities: [],
    assumptions: result.assumptions,
    metadataFindings: result.metadataFindings,
    docReferences: result.docReferences,
    devPrompt: "",
    research: result.research ?? "",
    ...(result.summary ? { summary: result.summary } : {}),
    ...(result.flow?.length ? { flow: result.flow } : {}),
    appliedStatus,
  };

  const record: AnalyzedActivityRecord = {
    ...params.existing,
    architectureReasoning: result.reasoning,
    architecturePayload: payload,
  };

  await setCachedAnalysis(params.provider, params.activityId, record);

  return { record, appliedStatus, statusError };
}

export async function applyRevisionResult(params: {
  provider: AiProvider;
  activityId: string;
  existing: AnalyzedActivityRecord;
  reasoning: string;
  devPrompt: string;
  summary?: string;
  flow?: string[];
  authorClickupId?: number | null;
}): Promise<{ record: AnalyzedActivityRecord; appliedStatus: string | null; statusError: string | null }> {
  let appliedStatus: string | null = null;
  let statusError: string | null = null;

  try {
    await createTaskComment(
      params.activityId,
      `Solução revisada e aprovada pelo arquiteto. ${params.reasoning}`,
      params.authorClickupId ?? null
    );
    await updateTaskStatus(params.activityId, APPROVED_STATUS);
    appliedStatus = APPROVED_STATUS;
  } catch (error) {
    statusError = error instanceof Error ? error.message : "Erro ao aplicar status no ClickUp.";
  }

  const previous = params.existing.architecturePayload;
  const payload: ArchitectPayload = {
    nativeSolution: previous?.nativeSolution ?? "",
    usesCustom: previous?.usesCustom ?? false,
    customJustification: previous?.customJustification ?? "",
    ambiguities: [],
    assumptions: previous?.assumptions ?? [],
    metadataFindings: previous?.metadataFindings ?? [],
    docReferences: previous?.docReferences ?? [],
    research: previous?.research ?? "",
    devPrompt: params.devPrompt,
    summary: params.summary || previous?.summary,
    flow: params.flow?.length ? params.flow : previous?.flow,
    appliedStatus: appliedStatus ?? previous?.appliedStatus ?? null,
  };

  const record: AnalyzedActivityRecord = {
    ...params.existing,
    architectureReasoning: params.reasoning,
    architecturePayload: payload,
  };

  await setCachedAnalysis(params.provider, params.activityId, record);

  return { record, appliedStatus, statusError };
}
