
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import cors from 'cors';
import dotenv from 'dotenv';
import { createPlanner } from './agents/planner';
import { createExecutor } from './agents/executor';
import { createVerifier } from './agents/verifier';

dotenv.config();

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Swagger Configuration
const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'AI Operations Assistant API',
            version: '1.0.0',
            description: 'API for Multi-Agent AI System (Planner, Executor, Verifier)',
        },
        servers: [
            {
                url: `http://localhost:${port}`,
            },
        ],
    },
    apis: ["./src/index.ts"],
};

const specs = swaggerJsdoc(options);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

/**
 * @swagger
 * components:
 *   schemas:
 *     TaskRequest:
 *       type: object
 *       required:
 *         - task
 *       properties:
 *         task:
 *           type: string
 *           description: The natural language task to perform
 *           example: "What is the weather in Tokyo?"
 *         model:
 *           type: string
 *           description: Ollama model to use
 *           default: "llama3"
 *     TaskResponse:
 *       type: object
 *       properties:
 *         plan:
 *           type: array
 *           items:
 *             type: string
 *           description: The generated plan steps
 *         executionResults:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               step: 
 *                 type: string
 *               output:
 *                 type: string
 *         verification:
 *           type: object
 *           properties:
 *             verified:
 *               type: boolean
 *             answer:
 *               type: string
 *             explanation:
 *               type: string
 */

/**
 * @swagger
 * /api/agent/run:
 *   post:
 *     summary: Run the AI Agent on a task
 *     tags: [Agent]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TaskRequest'
 *     responses:
 *       200:
 *         description: Successful execution
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskResponse'
 *       500:
 *         description: Server error
 */
app.post('/api/agent/run', async (req, res) => {
    const { task, model = 'llama3' } = req.body;

    if (!task) {
        return res.status(400).json({ error: 'Task is required' });
    }

    try {
        // 1. Planning
        const planner = await createPlanner(model);
        const plan = await planner.invoke({ input: task }) as string[];

        // 2. Execution
        const executionResults: any[] = [];
        const executor = await createExecutor(model);

        for (const step of plan) {
            const result = await executor.invoke({ input: step });
            executionResults.push({ step, output: result.output });
        }

        // 3. Verification
        const verifier = await createVerifier(model);
        const verificationResult = await verifier.invoke({
            task: task,
            result: executionResults.map(r => `Step: ${r.step}\nResult: ${r.output}`).join('\n\n')
        });

        res.json({
            plan,
            executionResults,
            verification: verificationResult
        });

    } catch (error: any) {
        console.error("Agent Error:", error);
        res.status(500).json({ error: error.message || 'Internal Server Error' });
    }
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log(`Swagger UI available at http://localhost:${port}/api-docs`);
});
