# Runs the Excel samples of check-content.js in the real Excel (Windows only).
# Reads one sample per line from standard input as base64, and answers with one line of base64 for each.
$ErrorActionPreference = 'Stop'
$inv = [Globalization.CultureInfo]::InvariantCulture
$errors = @{ -2146826288 = '#NULL!'; -2146826281 = '#DIV/0!'; -2146826273 = '#VALUE!'; -2146826265 = '#REF!'; -2146826259 = '#NAME?'; -2146826252 = '#NUM!'; -2146826246 = '#N/A' }
function Format-Value($v) {
  if ($null -eq $v) { return '' }
  if ($v -is [int]) { if ($errors[$v]) { return $errors[$v] } else { return "#ERROR $v" } }
  if ($v -is [bool]) { return $v.ToString().ToUpper() }
  if ($v -is [double]) { return ([math]::Round([decimal]$v, 10)).ToString('0.##########', $inv) }
  return [string]$v
}
$excel = New-Object -ComObject Excel.Application               # an own Excel, never the one the user has open
try {
  $excel.DisplayAlerts = $false
  $excel.ScreenUpdating = $false
  $book = $excel.Workbooks.Add()
  $excel.Calculation = -4135                                  # only when asked, see Calculate below
  $sheet = $book.Worksheets.Item(1)
  while ($null -ne ($line = [Console]::In.ReadLine())) {
    try {
      [void]$sheet.UsedRange.Clear()
      $code = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($line))
      $formulas = @()
      foreach ($row in $code -split "`n") {
        if ($row -notmatch '^([A-Z]+\d+): (.*)$') { throw "not a cell: $row" }
        $name = $Matches[1]; $rest = $Matches[2]; $start = $sheet.Range($name)
        if ($rest.StartsWith('=')) { $start.Formula2 = $rest; $formulas += , @($name, $start); continue }
        $parts = @($rest -split ' \| ' | ForEach-Object { $_.Trim() })
        $block = New-Object 'object[,]' 1, $parts.Count
        for ($i = 0; $i -lt $parts.Count; $i++) { $block[0, $i] = $parts[$i] }
        $start.Resize(1, $parts.Count).Formula = $block       # Excel reads each value as if it were typed
      }
      $excel.Calculate()
      $out = foreach ($f in $formulas) {
        if ($f[1].HasSpill) { $values = $f[1].SpillingToRange.Value2 } else { $values = $f[1].Value2 }
        $text = if ($values -is [array]) {
          (1..$values.GetLength(0) | ForEach-Object { $r = $_; (1..$values.GetLength(1) | ForEach-Object { Format-Value $values[$r, $_] }) -join ' | ' }) -join "`n"
        } else { Format-Value $values }
        if ($formulas.Count -gt 1) { "$($f[0]): " + $text.Replace("`n", "`n    ") } else { $text }
      }
      $answer = $out -join "`n"
    } catch { $answer = "FAILED: $($_.Exception.Message)" }
    [Console]::Out.WriteLine([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([string]$answer)))
  }
} finally {
  try { if ($book) { $book.Close($false) } } catch { }        # Excel must be closed even if the workbook is broken
  $excel.Quit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($excel)
}
