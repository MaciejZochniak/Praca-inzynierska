FROM eclipse-temurin:21-jdk

WORKDIR /app

RUN apt-get update && \
    apt-get install -y --no-install-recommends dos2unix python3 python3-pip && \
    pip3 install --no-cache-dir --break-system-packages pandas numpy scikit-learn psycopg2-binary && \
    rm -rf /var/lib/apt/lists/*

COPY .mvn/ .mvn
COPY mvnw pom.xml ./
RUN dos2unix mvnw && chmod +x mvnw
RUN ./mvnw dependency:go-offline -B

COPY src ./src

EXPOSE 8080
CMD ["./mvnw", "spring-boot:run"]