
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { getLLM } from "../llm/ollama";
import { z } from "zod";
import { StructuredOutputParser } from "@langchain/core/output_parsers";

const planSchema = z.array(z.string().describe("A step to verify or execute capabilities"));

export const createPlanner = async (modelName: string) => {
    const llm = getLLM(modelName);

    const parser = StructuredOutputParser.fromZodSchema(planSchema);

    const prompt = ChatPromptTemplate.fromMessages([
        ["system", `You are a Planner Agent. Your job is to break down a user's request into logical, sequential steps that can be executed by an Executor Agent.

The Executor has access to the following tools:
1. Weather Tool: Checks weather for a specific city.
2. Calculator Tool: Performs mathematical calculations.
3. OMDb Movie Tool: Fetches specific movie information like plot, director, actors, or ratings.
4. News Tool: Fetches latest news from India (English), optionally by category or keyword.

Instructions:
- Analyze the user's request carefully.
- If the request is about a specific topic (e.g., a movie), ONLY generate steps relevant to that topic using the appropriate tool.
- Do NOT generate steps for unrelated tools.
- Each step MUST contain specific entity names, values, or parameters needed for execution (e.g., 'Get info for The Dark Knight' instead of just 'Get movie info').
- Return ONLY a JSON array of strings. Do not include markdown code blocks or any other text.
- Example: ["Get weather in Tokyo", "Get news about technology"]`],
        ["user", "{input}\n\n{format_instructions}"]
    ]);

    const chain = prompt.pipe(llm).pipe(parser);

    return {
        invoke: async ({ input }: { input: string }) => {
            return await chain.invoke({
                input,
                format_instructions: parser.getFormatInstructions()
            });
        }
    };
};
