package cl.duoc.fullstack.eft;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:efttest;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "app.jwt.secret=test-secret-key-para-pruebas-1234567890",
        "spring.h2.console.enabled=false"
})
class EftBackendApplicationTests {

	@Test
	void contextLoads() {
	}

}
