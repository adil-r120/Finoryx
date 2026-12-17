// Power Query M Script: FactTransactions (transactions.csv)
// Grain: One row per successfully settled transaction.
let
    FolderPath = if Text.EndsWith(DataFolder, "\") then DataFolder else DataFolder & "\",
    Source = Csv.Document(
        File.Contents(FolderPath & "transactions.csv"),
        [Delimiter=",", Columns=18, Encoding=65001, QuoteStyle=QuoteStyle.Csv]
    ),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    RequiredColumns = {
        "transaction_id", "sender_id", "recipient_id", "transaction_amount",
        "incentive_amount", "recipient_credit", "transaction_status",
        "transaction_timestamp_utc", "transaction_date", "amount_category"
    },
    ValidatedSchema = if Table.HasColumns(PromotedHeaders, RequiredColumns)
        then PromotedHeaders
        else error "Schema validation failed: missing required columns in transactions.csv.",
    CleanedText = Table.TransformColumns(ValidatedSchema, {
        {"transaction_id", each Text.Trim(Text.Clean(_)), type text},
        {"transaction_status", each Text.Upper(Text.Trim(Text.Clean(_))), type text},
        {"day_name", each Text.Trim(Text.Clean(_)), type text},
        {"month_name", each Text.Trim(Text.Clean(_)), type text},
        {"year_month", each Text.Trim(Text.Clean(_)), type text},
        {"amount_category", each Text.Upper(Text.Trim(Text.Clean(_))), type text}
    }),
    TypedTable = Table.TransformColumnTypes(CleanedText, {
        {"transaction_id", type text},
        {"sender_id", Int64.Type},
        {"recipient_id", Int64.Type},
        {"transaction_amount", Currency.Type},
        {"incentive_amount", Currency.Type},
        {"recipient_credit", Currency.Type},
        {"transaction_status", type text},
        {"transaction_timestamp_utc", type datetimezone},
        {"transaction_date", type date},
        {"transaction_time", type time},
        {"transaction_hour", Int64.Type},
        {"day_name", type text},
        {"month_number", Int64.Type},
        {"month_name", type text},
        {"year", Int64.Type},
        {"year_month", type text},
        {"is_weekend", type logical},
        {"amount_category", type text}
    }, "en-US"),
    DistinctTx = Table.Distinct(TypedTable, {"transaction_id"}),
    RenamedColumns = Table.RenameColumns(DistinctTx, {
        {"transaction_amount", "Transaction Amount"},
        {"incentive_amount", "Incentive Amount"},
        {"recipient_credit", "Recipient Credit"},
        {"transaction_status", "Transaction Status"},
        {"transaction_timestamp_utc", "Transaction Timestamp (UTC)"},
        {"transaction_date", "Transaction Date"},
        {"transaction_time", "Transaction Time"},
        {"transaction_hour", "Transaction Hour"},
        {"day_name", "Day Name"},
        {"month_number", "Month Number"},
        {"month_name", "Month Name"},
        {"year", "Year"},
        {"year_month", "Year-Month"},
        {"is_weekend", "Is Weekend"},
        {"amount_category", "Amount Category"}
    })
in
    RenamedColumns
