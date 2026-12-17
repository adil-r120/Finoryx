package com.jpmc.midascore.repository;

import com.jpmc.midascore.entity.AppUser;
import com.jpmc.midascore.entity.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface AppUserRepository extends JpaRepository<AppUser, Long> {
    Optional<AppUser> findByUsernameIgnoreCase(String username);

    Optional<AppUser> findByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByEmailIgnoreCase(String email);

    long countByRoleAndEnabledTrue(UserRole role);

    long countByEnabledTrue();

    long countByEnabledFalse();

    long countByRole(UserRole role);

    Page<AppUser> findAllByOrderByIdAsc(Pageable pageable);

    @Query("""
            SELECT u FROM AppUser u
            WHERE (:role IS NULL OR u.role = :role)
              AND (:enabled IS NULL OR u.enabled = :enabled)
              AND (:search IS NULL OR LOWER(u.username) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<AppUser> searchUsers(
            @Param("role") UserRole role,
            @Param("enabled") Boolean enabled,
            @Param("search") String search,
            Pageable pageable);
}
