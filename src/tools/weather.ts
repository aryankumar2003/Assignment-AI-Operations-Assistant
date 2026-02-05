
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { fetchWithRetry } from "../utils/http";

const getWeatherDescription = (code: number): string => {
    const codes: Record<number, string> = {
        0: "Clear sky",
        1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
        45: "Fog", 48: "Depositing rime fog",
        51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
        61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
        71: "Slight snow", 73: "Moderate snow", 75: "Heavy snow",
        77: "Snow grains",
        80: "Slight rain showers", 81: "Moderate rain showers", 82: "Violent rain showers",
        85: "Slight snow showers", 86: "Heavy snow showers",
        95: "Thunderstorm", 96: "Thunderstorm with slight hail", 99: "Thunderstorm with heavy hail"
    };
    return codes[code] || "Unknown";
};

export const weatherTool = tool(
    async ({ city }: { city: string }) => {
        try {
            const geoResponse = await fetchWithRetry<any>(
                "https://geocoding-api.open-meteo.com/v1/search",
                {
                    params: {
                        name: city,
                        count: 1,
                        language: "en",
                        format: "json"
                    }
                }
            );

            if (!geoResponse.data.results || geoResponse.data.results.length === 0) {
                return `Error: Could not find location '${city}'`;
            }

            const { latitude, longitude, name, country } = geoResponse.data.results[0];

            const weatherResponse = await fetchWithRetry<any>(
                "https://api.open-meteo.com/v1/forecast",
                {
                    params: {
                        latitude,
                        longitude,
                        current: "temperature_2m,relative_humidity_2m,weather_code",
                        wind_speed_unit: "ms"
                    }
                }
            );

            const current = weatherResponse.data.current;

            return JSON.stringify({
                location: `${name}, ${country}`,
                temperature: `${current.temperature_2m}°C`,
                description: getWeatherDescription(current.weather_code),
                humidity: `${current.relative_humidity_2m}%`,
                source: "Open-Meteo (Free, No Key)"
            });

        } catch (error: any) {
            return `Error fetching weather: ${error.message}`;
        }
    },
    {
        name: "get_weather",
        description: "Get the current weather for a specific city.",
        schema: z.object({
            city: z.string().describe("The name of the city to get weather for"),
        }),
    }
);
