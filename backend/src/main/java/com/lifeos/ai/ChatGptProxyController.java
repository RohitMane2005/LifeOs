package com.lifeos.ai;

import com.lifeos.common.ApiResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

/**
 * REST controller that proxies AI requests to ChatGPT via session token.
 * The frontend sends the session token + prompt, and gets back the AI-generated text.
 */
@RestController
@RequestMapping("/api/v1/ai")
public class ChatGptProxyController {

    private static final Logger log = LoggerFactory.getLogger(ChatGptProxyController.class);
    private final ChatGptProxyService chatGptProxyService;

    public ChatGptProxyController(ChatGptProxyService chatGptProxyService) {
        this.chatGptProxyService = chatGptProxyService;
    }

    /**
     * Send a message to ChatGPT and get a response.
     */
    @PostMapping("/chat")
    public ApiResponse<ChatResponse> chat(@RequestBody ChatRequest request) {
        try {
            if (request.sessionToken() == null || request.sessionToken().isBlank()) {
    return ApiResponse.error("Session token is required. Add it in Settings → AI Journal.");
}
String token = request.sessionToken().trim();
if (!(token.startsWith("gsk_") || token.startsWith("sk-"))) {
    return ApiResponse.error("Invalid API key format. Must start with 'gsk_' (Groq) or 'sk-' (OpenAI).");
}
if (request.message() == null || request.message().isBlank()) {
    return ApiResponse.error("Message is required.");
}

            String systemPrompt = request.systemPrompt() != null ? request.systemPrompt() : "";
            String result = chatGptProxyService.sendMessage(
                    request.sessionToken().trim(),
                    systemPrompt,
                    request.message().trim(),
                    request.history()
            );

            return ApiResponse.ok(new ChatResponse(result));
        } catch (Exception e) {
            log.error("AI proxy error: {}", e.getMessage());
            return ApiResponse.error(e.getMessage());
        }
    }

    /**
     * Test if an API key is valid.
     */
    @PostMapping("/test-token")
    public ApiResponse<String> testToken(@RequestBody TokenTestRequest request) {
        try {
            if (request.sessionToken() == null || request.sessionToken().isBlank()) {
                return ApiResponse.error("API key is required.");
            }

            // Try to send a simple message to verify the token works
            chatGptProxyService.sendMessage(
                    request.sessionToken().trim(),
                    "You are a test bot. Reply with exactly: TOKEN_VALID",
                    "Test",
                    null
            );

            return ApiResponse.ok("Token is valid and working!");
        } catch (Exception e) {
            return ApiResponse.error("Token validation failed: " + e.getMessage());
        }
    }

    /**
     * Invalidate any cached state.
     */
    @PostMapping("/invalidate-cache")
    public ApiResponse<String> invalidateCache() {
        chatGptProxyService.invalidateCache();
        return ApiResponse.ok("Cache invalidated.");
    }

    // ---- Request/Response DTOs ----

    public record ChatMessageDto(
            String role,
            String content
    ) {}

    public record ChatRequest(
            String sessionToken,
            String systemPrompt,
            String message,
            java.util.List<ChatMessageDto> history
    ) {}

    public record ChatResponse(
            String text
    ) {}

    public record TokenTestRequest(
            String sessionToken
    ) {}
}
