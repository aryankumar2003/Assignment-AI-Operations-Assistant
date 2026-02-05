
import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const calculatorTool = tool(
    async ({ expression }: { expression: string }) => {
        try {
            if (/[^0-9+\-*/().\s^%e]/.test(expression)) {
                return "Error: Invalid characters in expression. Only numbers and basic math operators are allowed.";
            }

            const result = new Function(`return ${expression}`)();

            return JSON.stringify({
                expression,
                result: result
            });
        } catch (error: any) {
            return `Error evaluating expression: ${error.message}`;
        }
    },
    {
        name: "calculator",
        description: "Evaluate a mathematical expression. Use this for any math calculations.",
        schema: z.object({
            expression: z.string().describe("The mathematical expression to evaluate (e.g., '2 + 2 * 5'). Only supports basic arithmetic."),
        }),
    }
);
