package com.jpmc.midascore.controller;

import com.jpmc.midascore.component.DatabaseConduit;
import com.jpmc.midascore.entity.UserRecord;
import com.jpmc.midascore.foundation.Balance;
import com.jpmc.midascore.security.AccountAccessService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class BalanceController {
    private final DatabaseConduit databaseConduit;
    private final AccountAccessService accountAccessService;

    public BalanceController(DatabaseConduit databaseConduit, AccountAccessService accountAccessService) {
        this.databaseConduit = databaseConduit;
        this.accountAccessService = accountAccessService;
    }

    @GetMapping("/balance")
    public Balance getBalance(@RequestParam("userId") long userId) {
        Long allowedAccountId = accountAccessService.requireOwnedAccountId(userId);
        UserRecord user = databaseConduit.findById(allowedAccountId);
        if (user != null) {
            return new Balance(user.getBalance().floatValue());
        }
        return new Balance(0.0f);
    }

    @GetMapping("/api/accounts/me/balance")
    public Balance getMyBalance() {
        Long ownedAccountId = accountAccessService.requireOwnedAccountId(null);
        UserRecord user = ownedAccountId != null ? databaseConduit.findById(ownedAccountId) : null;
        if (user != null) {
            return new Balance(user.getBalance().floatValue());
        }
        return new Balance(0.0f);
    }
}
