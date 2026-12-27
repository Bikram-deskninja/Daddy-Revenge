package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.example.R

val OswaldFontFamily = FontFamily(Font(R.font.oswald, FontWeight.Bold))
val RajdhaniFontFamily = FontFamily(Font(R.font.rajdhani, FontWeight.Medium))

private val DaddyRevengeColorScheme = darkColorScheme(
  primary = TacticalAmber,
  secondary = TacticalCyan,
  tertiary = AlertCrimson,
  background = DeepSlate,
  surface = SteelSurface,
  onPrimary = DeepSlate,
  onSecondary = DeepSlate,
  onBackground = MistText,
  onSurface = MistText,
)

private val DaddyRevengeTypography = Typography(
  displayLarge = TextStyle(
    fontFamily = OswaldFontFamily,
    fontWeight = FontWeight.Bold,
    fontSize = 36.sp,
    letterSpacing = 2.sp,
  ),
  bodyLarge = TextStyle(
    fontFamily = RajdhaniFontFamily,
    fontWeight = FontWeight.Medium,
    fontSize = 16.sp,
  ),
)

@Composable
fun MyApplicationTheme(
  content: @Composable () -> Unit,
) {
  MaterialTheme(
    colorScheme = DaddyRevengeColorScheme,
    typography = DaddyRevengeTypography,
    content = content,
  )
}
