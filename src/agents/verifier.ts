import { ChatPromptTemplate } from "@langchain/core/prompts";
import { getLLM } from "../llm/ollama";
import { z } from "zod";
import { StructuredOutputParser } from "@langchain/core/output_parsers";

const verifierSchema = z.object({
    verified: z.boolean().describe("Whether the task was successfully completed based on the results."),
    answer: z.string().describe("The final, consolidated answer to the user's task."),
    explanation: z.string().describe("Explanation of how the answer was derived or why it failed.")
});

export const createVerifier = async (modelName: string) => {
    const llm = getLLM(modelName);

    const parser = StructuredOutputParser.fromZodSchema(verifierSchema);

    const prompt = ChatPromptTemplate.fromMessages([
        ["system", `You are a Quality Assurance Verifier. Review the results of a task execution.
        
Instructions:
- Analyze the 'Original Task' and 'Execution Result'.
- Check if the result actually answers the task.
- If verified: Set 'verified' to true and provide a clear, natural language summary in 'answer'.
- If failed or incomplete: Set 'verified' to false, provide a polite apology in 'answer', and explain what is missing in 'explanation'.
- Ensure output is strictly JSON matching the schema.`],
        ["user", "Original Task: {task}\n\nExecution Result: {result}\n\n{format_instructions}"]
    ]);

    const chain = prompt.pipe(llm).pipe(parser);

    return {
        invoke: async ({ task, result }: { task: string; result: string }) => {
            return await chain.invoke({
                task,
                result,
                format_instructions: parser.getFormatInstructions()
            });
        }
    };
};
