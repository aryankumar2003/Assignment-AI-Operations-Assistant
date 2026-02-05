
import { getLLM } from "../llm/ollama";
import { tools } from "../tools/index";
import { z } from "zod";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { StructuredOutputParser } from "@langchain/core/output_parsers";

// Define the output schema
const toolCallSchema = z.object({
    toolName: z.string().describe("The name of the tool to use, or 'none' if no tool is needed."),
    toolArgs: z.any().describe("The arguments to pass to the tool, as a JSON object."),
});

export const createExecutor = async (modelName: string) => {
    const llm = getLLM(modelName);

    const toolDescriptions = tools.map(t => {
        const schema = t.schema as z.ZodObject<any>;
        // Basic check 
        if (schema instanceof z.ZodObject) {
            const args = Object.entries(schema.shape).map(([key, value]) => {
                const field = value as any;
                return `    ${key}: ${field.description || "string"}`;
            }).join("\n");
            return `- ${t.name}: ${t.description}\n  Arguments:\n${args}`;
        }
        return `- ${t.name}: ${t.description}`;
    }).join("\n\n");

    const parser = StructuredOutputParser.fromZodSchema(toolCallSchema);

    const prompt = ChatPromptTemplate.fromMessages([
        ["system", `You are an Executor Agent. You receive a single step and must determine if a tool is needed to complete it.
Available Tools:
${toolDescriptions}
none: usage 'none' if the step does not require a tool or can be answered directly.

Response Format: JSON matching schema.`],
        ["user", "{input}\n\n{format_instructions}"]
    ]);

    const chain = prompt.pipe(llm).pipe(parser);

    const invoke = async ({ input }: { input: string }) => {
        try {
            // 1. Determine tool
            const response = await chain.invoke({
                input,
                format_instructions: parser.getFormatInstructions()
            });

            if (response.toolName === "none") {
                return { output: "Step completed without tool." };
            }

            console.log("DEBUG: Tool Name:", response.toolName);
            console.log("DEBUG: Tool Args:", JSON.stringify(response.toolArgs, null, 2));

            // 2. Find tool
            const tool = tools.find(t => t.name === response.toolName);
            if (!tool) {
                return { output: `Error: Tool '${response.toolName}' not found.` };
            }

            // 3. Call tool
            const toolOutput = await (tool as any).invoke(response.toolArgs);

            return { output: toolOutput };

        } catch (error: any) {
            return { output: `Error executing step: ${error.message}` };
        }
    };

    return { invoke };
};
