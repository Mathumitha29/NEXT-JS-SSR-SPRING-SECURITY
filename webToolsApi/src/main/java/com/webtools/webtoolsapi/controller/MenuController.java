package com.webtools.webtoolsapi.controller;

import com.webtools.webtoolsapi.dto.MenuItem;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class MenuController {

    @GetMapping("/menu")
    public List<MenuItem> getMenu() {
        return List.of(
                new MenuItem(1, "Dashboard", "/dashboard"),
                new MenuItem(2, "Reports", "/reports"),
                new MenuItem(3, "Settings", "/settings"),
                new MenuItem(4, "Users", "/users")
        );
    }
}
