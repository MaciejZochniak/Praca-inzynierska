package pl.zochniak.ogrodbackend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import pl.zochniak.ogrodbackend.entity.Analytics;

import java.util.List;

public interface AnalyticsRepository extends JpaRepository<Analytics, Long> {

    @Query("SELECT a FROM Analytics a JOIN FETCH a.itemId i LEFT JOIN FETCH i.category ORDER BY a.month ASC")
    List<Analytics> findAllWithItems();

    void deleteByItemId_Id(Long itemId);
}
