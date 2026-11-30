package com.mishiko.infrastructure.adapter.out.persistence.repository;

import com.mishiko.infrastructure.adapter.out.persistence.entity.RestauranteEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RestauranteJpaRepository extends JpaRepository<RestauranteEntity, Long> {
}
