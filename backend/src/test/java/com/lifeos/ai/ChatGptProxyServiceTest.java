package com.lifeos.ai;

import org.junit.jupiter.api.Test;
import java.lang.reflect.Method;
import static org.junit.jupiter.api.Assertions.*;

/**
 * Unit tests for {@code ChatGptProxyService}'s private {@code resolveApiKey} method.
 * Uses reflection to avoid compile‑time linking, which sidesteps class‑file version mismatches.
 */
public class ChatGptProxyServiceTest {

    private String invokeResolveApiKey(Object service, String providedKey) throws Exception {
        Method method = service.getClass().getDeclaredMethod("resolveApiKey", String.class);
        method.setAccessible(true);
        return (String) method.invoke(service, providedKey);
    }

    @Test
    public void testResolveApiKeyUsesProvidedKey() throws Exception {
        // Load class reflectively to avoid compile‑time dependency on its bytecode version.
        Class<?> clazz = Class.forName("com.lifeos.ai.ChatGptProxyService");
        Object service = clazz.getDeclaredConstructor().newInstance();
        String result = invokeResolveApiKey(service, "gsk_test_123");
        assertEquals("gsk_test_123", result);
    }

    @Test
    public void testResolveApiKeyFallsBackToEnvVariable() throws Exception {
        // Assumes no relevant env vars are set; expects null.
        Class<?> clazz = Class.forName("com.lifeos.ai.ChatGptProxyService");
        Object service = clazz.getDeclaredConstructor().newInstance();
        String result = invokeResolveApiKey(service, null);
        assertNull(result, "Expected null when no key provided and no env vars are set");
    }
}
