package com.lifeos.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * AI Service for Journal Transformation and Assistant.
 * Uses Groq (Llama 3.3 70B) for lightning-fast, free AI responses,
 * with automatic fallback to OpenAI if an sk-... key is provided.
 */
@Service
public class ChatGptProxyService {

    private static final Logger log = LoggerFactory.getLogger(ChatGptProxyService.class);

    private static final String GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
    private static final String GROQ_DEFAULT_MODEL = "openai/gpt-oss-120b";

    private static final String OPENAI_ENDPOINT = "https://api.openai.com/v1/chat/completions";
    private static final String OPENAI_DEFAULT_MODEL = "gpt-4o-mini";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(20))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    /**
     * Send a prompt to Groq / OpenAI and get the response text without history.
     */
    public String sendMessage(String tokenOrKey, String systemPrompt, String userMessage) throws Exception {
        return sendMessage(tokenOrKey, systemPrompt, userMessage, null);
    }

    /**
     * Send a prompt to Groq / OpenAI with conversational history.
     */
    public String sendMessage(String tokenOrKey, String systemPrompt, String userMessage, java.util.List<ChatGptProxyController.ChatMessageDto> history) throws Exception {
        String effectiveKey = resolveApiKey(tokenOrKey);

        if (effectiveKey == null || effectiveKey.isBlank()) {
            throw new RuntimeException("No Groq or OpenAI API key configured. Please add your key in Settings → AI Journal.");
        }

        String endpoint;
        String model;

        if (effectiveKey.startsWith("sk-")) {
            endpoint = OPENAI_ENDPOINT;
            model = OPENAI_DEFAULT_MODEL;
            log.info("Using OpenAI endpoint with model {}", model);
        } else {
            endpoint = GROQ_ENDPOINT;
            model = GROQ_DEFAULT_MODEL;
            log.info("Using Groq endpoint with model {}", model);
        }

        ObjectNode payload = objectMapper.createObjectNode();
        payload.put("model", model);
        payload.put("temperature", 0.7);

        ArrayNode messages = payload.putArray("messages");

        if (systemPrompt != null && !systemPrompt.isBlank()) {
            ObjectNode sys = messages.addObject();
            sys.put("role", "system");
            sys.put("content", systemPrompt);
        }

        // Append conversation history if provided
        if (history != null && !history.isEmpty()) {
            for (ChatGptProxyController.ChatMessageDto h : history) {
                if (h != null && h.content() != null && !h.content().isBlank()) {
                    ObjectNode hMsg = messages.addObject();
                    String r = ("assistant".equalsIgnoreCase(h.role()) || "bot".equalsIgnoreCase(h.role())) ? "assistant" : "user";
                    hMsg.put("role", r);
                    hMsg.put("content", h.content());
                }
            }
        }

        // Current user message
        ObjectNode user = messages.addObject();
        user.put("role", "user");
        user.put("content", userMessage);

        String jsonBody = objectMapper.writeValueAsString(payload);
        log.info("Sending AI request to {} with payload size {} bytes", endpoint, jsonBody.length());

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .header("Authorization", "Bearer " + effectiveKey)
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        log.info("AI response received: status {}", response.statusCode());

        if (response.statusCode() == 401) {
            log.error("AI authentication failed (401). Key may be invalid.");
            throw new RuntimeException("Invalid API key. Please check your Groq/OpenAI key in Settings.");
        }

        if (response.statusCode() != 200) {
            log.error("AI request failed. Status: {}, Body: {}", response.statusCode(), response.body());
            String errorMsg = extractErrorMessage(response.body());
            throw new RuntimeException("AI request failed (" + response.statusCode() + "): " + errorMsg);
        }

        JsonNode json = objectMapper.readTree(response.body());
        JsonNode choices = json.path("choices");

        if (!choices.isArray() || choices.isEmpty()) {
            throw new RuntimeException("No response choices returned by AI provider.");
        }

        String content = choices.get(0).path("message").path("content").asText("");
        if (content.isBlank()) {
            throw new RuntimeException("Empty response received from AI provider.");
        }

        return content;
    }

    private String resolveApiKey(String userProvidedKey) {
        if (userProvidedKey != null && !userProvidedKey.isBlank()) {
            return userProvidedKey.trim();
        }
        String envGroq = System.getenv("GROQ_API_KEY");
        if (envGroq != null && !envGroq.isBlank()) return envGroq.trim();

        String envOpenAi = System.getenv("OPENAI_API_KEY");
        if (envOpenAi != null && !envOpenAi.isBlank()) return envOpenAi.trim();

        return null;
    }

    private String extractErrorMessage(String responseBody) {
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode err = root.path("error");
            if (!err.isMissingNode()) {
                String msg = err.path("message").asText(null);
                if (msg != null && !msg.isBlank()) return msg;
            }
        } catch (Exception ignored) {
        }
        return responseBody.length() > 200 ? responseBody.substring(0, 200) + "..." : responseBody;
    }

    public void invalidateCache() {
        // Stateless API, no-op needed
    }
}
