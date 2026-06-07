package com.webtools.webtoolsapi.dto;

import java.util.List;

public record UserInfo(String name, String email, String objectId, List<String> roles) {}
