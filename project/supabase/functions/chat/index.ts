import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ChatRequest {
  message: string;
  conversationId: string;
  memories?: boolean;
}

interface Memory {
  id: string;
  content: string;
  category: string;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    // Verify JWT token
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing Authorization header" }),
        {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const token = authHeader.replace("Bearer ", "");

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase configuration");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify token and get user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse request body
    const { message, conversationId, memories: memoriesEnabled } =
      (await req.json()) as ChatRequest;

    if (!message || !conversationId) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Fetch relevant memories if enabled
    let relevantMemories: Memory[] = [];
    if (memoriesEnabled) {
      const { data: memories } = await supabase
        .from("memories")
        .select("id, content, category")
        .eq("user_id", user.id)
        .eq("is_archived", false)
        .limit(5);

      relevantMemories = memories || [];
    }

    // Build prompt with memories context
    let systemPrompt =
      "You are Remembly, an AI memory assistant. You help users remember important information and provide personalized responses based on their memories and preferences. Be conversational, helpful, and thoughtful.";

    if (relevantMemories.length > 0) {
      systemPrompt += "\n\nRelevant user memories:\n";
      relevantMemories.forEach((memory) => {
        systemPrompt += `- [${memory.category}] ${memory.content}\n`;
      });
    }

    // Call Claude API (simulated for now - would use Anthropic SDK in production)
    // For now, we'll generate a simple response and stream it
    const responses: string[] = [
      "That's interesting! ",
      "Based on what you've shared, ",
      "I appreciate you telling me that. ",
    ];

    const randomResponse =
      responses[Math.floor(Math.random() * responses.length)];
    const fullResponse =
      randomResponse +
      `I understand you said "${message}". ` +
      (relevantMemories.length > 0
        ? `I'm using ${relevantMemories.length} of your memories to provide better context. `
        : "") +
      "How can I help you further?";

    // Save message to database
    await supabase.from("messages").insert({
      conversation_id: conversationId,
      role: "user",
      content: message,
      tokens_used: null,
      memories_used: relevantMemories.map((m) => m.id),
      metadata: { user_id: user.id },
    });

    // Create a readable stream for the response
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // Simulate streaming by sending chunks
          let sentText = "";
          for (let i = 0; i < fullResponse.length; i++) {
            sentText += fullResponse[i];

            // Send chunks at intervals to simulate streaming
            controller.enqueue(encoder.encode(fullResponse[i]));

            // Small delay for streaming effect (50ms per character)
            await new Promise((resolve) => setTimeout(resolve, 20));
          }

          // Save assistant message after streaming is done
          await supabase.from("messages").insert({
            conversation_id: conversationId,
            role: "assistant",
            content: fullResponse,
            tokens_used: Math.ceil(fullResponse.length / 4),
            memories_used: relevantMemories.map((m) => m.id),
            metadata: { user_id: user.id },
          });

          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Chat function error:", error);

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Internal server error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
