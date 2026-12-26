# Runs the DAX samples of check-content.js in the data model of the real Excel, which uses the same engine as Power BI (Windows only).
# The first line of standard input is the model, each further line is a query. Lines are base64, and so are the answers.
$ErrorActionPreference = 'Stop'
$inv = [Globalization.CultureInfo]::InvariantCulture
function Read-Line64 { $l = [Console]::In.ReadLine(); if ($null -eq $l) { return $null }; [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($l)) }
function Format-Value($v) {
  if ($null -eq $v -or $v -is [DBNull]) { return '' }
  if ($v -is [datetime]) { return $v.ToString('yyyy-MM-dd') }
  if ($v -is [bool]) { return $v.ToString().ToUpper() }
  if ($v -is [string]) { return $v }
  return ([math]::Round([decimal]$v, 4)).ToString('0.####', $inv)
}
$excel = New-Object -ComObject Excel.Application               # an own Excel, never the one the user has open
try {
  $excel.DisplayAlerts = $false
  $excel.ScreenUpdating = $false
  $book = $excel.Workbooks.Add()
  $model = Read-Line64 | ConvertFrom-Json
  foreach ($t in $model.tables) {
    $sheet = $book.Worksheets.Add()
    $block = New-Object 'object[,]' ($t.rows.Count + 1), $t.columns.Count
    for ($c = 0; $c -lt $t.columns.Count; $c++) {
      $block[0, $c] = $t.columns[$c]
      for ($r = 0; $r -lt $t.rows.Count; $r++) { $block[($r + 1), $c] = $t.rows[$r][$c] }
    }
    $range = $sheet.Range('A1').Resize($t.rows.Count + 1, $t.columns.Count)
    for ($c = 0; $c -lt $t.columns.Count; $c++) { if ($t.columns[$c] -eq 'Month') { $range.Columns.Item($c + 1).NumberFormat = '@' } }
    $range.Formula = $block
    $sheet.ListObjects.Add(1, $range, $null, 1).Name = $t.name
    [void]$book.Connections.Add2("Model_$($t.name)", '', "WORKSHEET;$($book.FullName)", "$($book.Name)!$($t.name)", 7, $true, $false)
  }
  $column = { param($t, $c) $book.Model.ModelTables.Item($t).ModelTableColumns.Item($c) }
  foreach ($r in $model.relationships) { [void]$book.Model.ModelRelationships.Add((& $column $r[0] $r[1]), (& $column $r[2] $r[3])) }
  $ado = $book.Model.DataModelConnection.ModelConnection.ADOConnection
  while ($null -ne ($query = Read-Line64)) {
    try {
      $rs = $ado.Execute($query)
      $names = @($rs.Fields | ForEach-Object { if ($_.Name -match '\[([^\]]+)\]$') { $Matches[1] } else { $_.Name } })
      $out = @($names -join ' | ')
      while (-not $rs.EOF) { $out += (@($rs.Fields | ForEach-Object { Format-Value $_.Value }) -join ' | '); $rs.MoveNext() }
      $answer = $out -join "`n"
    } catch { $answer = "FAILED: $($_.Exception.Message)" }
    [Console]::Out.WriteLine([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([string]$answer)))
  }
} catch { [Console]::Error.WriteLine($_.Exception.Message + $_.ScriptStackTrace) } finally {
  try { if ($book) { $book.Close($false) } } catch { }        # Excel must be closed even if the workbook is broken
  $excel.Quit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($excel)
}
