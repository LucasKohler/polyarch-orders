#!/bin/bash
# PolyArch Orders - SQL Server init helper
# Waits for sqlserver to be ready, then runs the DDL script via sqlcmd.
# Intended to be used from a one-shot init container in docker-compose (like kafka-init).

set -e

echo "Waiting for SQL Server to be ready..."
until /opt/mssql-tools18/bin/sqlcmd -S sqlserver -U sa -P "${MSSQL_SA_PASSWORD:-YourStrong@Passw0rd}" -Q "SELECT 1" -C -No -b > /dev/null 2>&1; do
  echo "SQL Server not ready yet... sleeping 2s"
  sleep 2
done

echo "SQL Server is ready. Running init script..."
/opt/mssql-tools18/bin/sqlcmd -S sqlserver -U sa -P "${MSSQL_SA_PASSWORD:-YourStrong@Passw0rd}" -d master -i /init/init-sqlserver.sql -C -No

echo "SQL Server init script completed successfully."
