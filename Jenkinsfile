pipeline {
    // This job must run on the Ubuntu VM that hosts StudyFlow's Docker daemon.
    agent any

    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    triggers {
        pollSCM('* * * * *')
    }

    environment {
        COMPOSE_PROJECT_NAME = 'studyflow'
        MYSQL_DATABASE = '6703711_studyflow'
        MYSQL_USER = 'u6703711'
        MYSQL_ROOT_PASSWORD = credentials('studyflow-mysql-root-password')
        MYSQL_PASSWORD = credentials('studyflow-mysql-password')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Validate Docker Compose') {
            steps {
                sh '''
                    set +x
                    set -eu
                    test "$(uname -s)" = Linux
                    command -v curl > /dev/null
                    docker info > /dev/null
                    docker compose version
                    docker compose --env-file /dev/null -f docker-compose.yml config --quiet

                    # Refuse to take over containers from another Compose project.
                    # Resolve a name first, so Docker errors cannot be mistaken for absence.
                    for name in studyflow-web studyflow-mysql studyflow-phpmyadmin; do
                        existing=$(docker ps -a --filter "name=^/${name}$" --format '{{.Names}}')
                        if [ -n "$existing" ]; then
                            project=$(docker inspect --format '{{ index .Config.Labels "com.docker.compose.project" }}' "$name")
                            if [ "$project" != "$COMPOSE_PROJECT_NAME" ]; then
                                echo "Refusing to replace $name: its Compose project is not studyflow."
                                echo 'Review its project and MySQL volume before migrating it.'
                                exit 1
                            fi
                            if [ "$name" = studyflow-mysql ]; then
                                volume=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/var/lib/mysql"}}{{.Name}}{{end}}{{end}}' "$name")
                                if [ "$volume" != "${COMPOSE_PROJECT_NAME}_mysql_data" ]; then
                                    echo 'Refusing to switch the existing MySQL data mount. Review its volume first.'
                                    exit 1
                                fi
                            fi
                        fi
                    done
                '''
            }
        }

        stage('Build web image') {
            steps {
                sh '''
                    set +x
                    set -eu
                    docker compose --env-file /dev/null -f docker-compose.yml build web
                '''
            }
        }

        stage('Deploy') {
            steps {
                sh '''
                    set +x
                    set -eu
                    docker compose --env-file /dev/null -f docker-compose.yml up -d --no-build mysql web phpmyadmin
                '''
            }
        }

        stage('Health check') {
            steps {
                sh '''
                    set +x
                    set -eu
                    for attempt in $(seq 1 60); do
                        if curl --fail --silent --show-error \
                            --connect-timeout 2 --max-time 5 --output /dev/null \
                            http://127.0.0.1:8084/api/assignments; then
                            echo 'StudyFlow API and database query succeeded.'
                            exit 0
                        fi
                        sleep 5
                    done
                    echo 'StudyFlow health check failed.'
                    exit 1
                '''
            }
        }

        stage('Check containers') {
            steps {
                sh '''
                    set +x
                    set -eu
                    docker compose --env-file /dev/null -f docker-compose.yml ps --all
                    for service in mysql web phpmyadmin; do
                        id=$(docker compose --env-file /dev/null -f docker-compose.yml ps -q "$service")
                        test -n "$id"
                        test "$(docker inspect --format '{{.State.Running}}' "$id")" = true
                    done
                '''
            }
        }
    }

    post {
        unsuccessful {
            echo 'Build/deployment did not finish successfully. Inspect the failed stage; existing volumes are preserved.'
        }
    }
}
