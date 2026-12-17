// Power Query M Script: DimCustomer (customers.csv)
// Grain: One row per synthetic financial account.
let
    FolderPath = if Text.EndsWith(DataFolder, "\") then DataFolder else DataFolder & "\",
    Source = Csv.Document(
        File.Contents(FolderPath & "customers.csv"),
        [Delimiter=",", Columns=4, Encoding=65001, QuoteStyle=QuoteStyle.Csv]
    ),
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    RequiredColumns = {"customer_id", "customer_reference", "current_balance", "snapshot_date"},
    ValidatedSchema = if Table.HasColumns(PromotedHeaders, RequiredColumns)
        then PromotedHeaders
        else error "Schema validation failed: missing required columns in customers.csv.",
    TrimmedText = Table.TransformColumns(ValidatedSchema, {
        {"customer_reference", each Text.Trim(Text.Clean(_)), type text}
    }),
    TypedTable = Table.TransformColumnTypes(TrimmedText, {
        {"customer_id", Int64.Type},
        {"customer_reference", type text},
        {"current_balance", Currency.Type},
        {"snapshot_date", type date}
    }),
    RemovedNullKeys = Table.SelectRows(TypedTable, each [customer_id] <> null),
    DistinctCustomers = Table.Distinct(RemovedNullKeys, {"customer_id"}),
    RenamedColumns = Table.RenameColumns(DistinctCustomers, {
        {"customer_reference", "Customer Reference"},
        {"current_balance", "Current Balance"},
        {"snapshot_date", "Snapshot Date"}
    })
in
    RenamedColumns
