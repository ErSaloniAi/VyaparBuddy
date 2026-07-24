from django.db import migrations

TABLES = [
    "transactions_idempotencyrecord",
]

def get_forward_sql():
    sql = []
    for table in TABLES:
        sql.append(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;")
        sql.append(
            f"CREATE POLICY tenant_isolation_policy ON {table} "
            f"FOR ALL "
            f"USING (business_id = NULLIF(current_setting('app.current_business_id', true), '')::integer) "
            f"WITH CHECK (business_id = NULLIF(current_setting('app.current_business_id', true), '')::integer);"
        )
    return "\n".join(sql)

def get_reverse_sql():
    sql = []
    for table in TABLES:
        sql.append(f"DROP POLICY IF EXISTS tenant_isolation_policy ON {table};")
        sql.append(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;")
    return "\n".join(sql)

class Migration(migrations.Migration):

    dependencies = [
        ('transactions', '0004_idempotencyrecord'),
    ]

    operations = [
        migrations.RunSQL(
            sql=get_forward_sql(),
            reverse_sql=get_reverse_sql()
        )
    ]
