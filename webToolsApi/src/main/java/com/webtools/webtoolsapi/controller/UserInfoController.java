package com.webtools.webtoolsapi.controller;

import com.webtools.webtoolsapi.dto.UserInfo;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class UserInfoController {

    /**
     * Accessible by any authenticated user with ADMIN or VIEWER role.
     */
    @GetMapping("/userInfo")
    public UserInfo getUserInfo(@AuthenticationPrincipal Jwt jwt) {
        String userName = jwt.getClaimAsString("userName");
        String email = jwt.getClaimAsString("email");
        String group = jwt.getClaimAsString("group");
        return new UserInfo(userName, email, group);
    }
}
