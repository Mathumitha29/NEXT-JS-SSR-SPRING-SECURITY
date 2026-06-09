package com.webtools.webtoolsapi.controller;

import com.webtools.webtoolsapi.dto.SectionDetails;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DetailsController {

    @GetMapping("/viewDetails")
    @PreAuthorize("hasRole('VIEWER')")
    public String getViewDetails() {
        return "VIEWER API CALLED!";
//        return new SectionDetails("View", List.of(
//                "Report A",
//                "Report B",
//                "Analytics Dashboard"
//        ));
    }

    @GetMapping("/adminDetails")
    @PreAuthorize("hasRole('ADMIN')")
    public SectionDetails getAdminDetails() {
        return new SectionDetails("Admin", List.of(
                "User Management",
                "System Configuration",
                "Audit Logs"
        ));
    }
}
