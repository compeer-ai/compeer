import { createServer } from "@compeer-ai/framework";
import { ciRunService } from "@/services/ciRunService";
import { introspectionService } from "@/services/introspectionService";

Bun.serve(createServer({ ciRunService, introspectionService }));
