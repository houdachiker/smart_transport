package com.smarttransport.config;

import com.smarttransport.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.*;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.security.core.userdetails.UserDetailsService;

import java.util.List;

@Component
@RequiredArgsConstructor
public class WebSocketAuthInterceptor implements ChannelInterceptor {
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(message);
        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String header = accessor.getFirstNativeHeader("Authorization");
            if (header != null && header.startsWith("Bearer ")) {
                try {
                    String token = header.substring(7);
                    String username = jwtService.extractUsername(token);
                    var user = userDetailsService.loadUserByUsername(username);
                    if (jwtService.isTokenValid(token, username)) {
                        accessor.setUser(new UsernamePasswordAuthenticationToken(
                                user, null, user.getAuthorities()));
                    }
                } catch (RuntimeException ignored) {
                    // Invalid websocket tokens remain anonymous.
                }
            }
        }
        return message;
    }
}
