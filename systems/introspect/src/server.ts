import { createServer } from "@compeer-ai/framework";
import { ciRunService } from "@/services/ciRunService";
import { introspectionService } from "@/services/introspectionService";

export const server = createServer({ ciRunService, introspectionService });
