
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { fetchWithRetry } from "../utils/http";
import dotenv from "dotenv";

dotenv.config();

export const newsTool = tool(
    async ({ category, query }: { category?: string; query?: string }) => {
        const apiKey = process.env.NEWSDATA_API_KEY;
        if (!apiKey) {
            return "Error: NEWSDATA_API_KEY is not set in the environment variables.";
        }

        try {
            const params: any = {
                apikey: apiKey,
                country: "in",
                language: "en",
                removeduplicate: "1",
            };

            if (category) {
                params.category = category;
            } else {
                params.category = "top";
            }

            if (query) {
                params.q = query;
            }

            const response = await fetchWithRetry<any>("https://newsdata.io/api/1/latest", { params });
            const data = response.data;

            if (data.status === "error") {
                return `Error: ${data.results.message || "Unknown error"}`;
            }

            if (!data.results || data.results.length === 0) {
                return "No news found.";
            }

            const articles = data.results.slice(0, 5).map((article: any) => ({
                title: article.title,
                link: article.link,
                source: article.source_id,
                pubDate: article.pubDate,
                description: article.description ? article.description.substring(0, 500) + "..." : "No description available.",
                country: article.country,
                category: article.category
            }));

            return JSON.stringify(articles, null, 2);

        } catch (error: any) {
            return `Error fetching news: ${error.message}`;
        }
    },
    {
        name: "get_latest_news",
        description: "Get latest news from India in English. Supports filtering by category (business, entertainment, health, science, sports, technology, top, world) or searching by keyword.",
        schema: z.object({
            category: z.string().optional().describe("The news category (e.g., 'technology', 'sports', 'business'). Default is general news."),
            query: z.string().optional().describe("A search keyword to find specific news (e.g., 'cricket', 'budget')."),
        }),
    }
);
