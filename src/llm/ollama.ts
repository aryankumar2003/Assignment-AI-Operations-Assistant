
import { ChatOllama } from "@langchain/ollama";

export const getLLM = (modelName: string = "llama3") => {
    return new ChatOllama({
        baseUrl: "http://localhost:11434",
        model: modelName,
        temperature: 0,
    });
};
