#include "CorpusInterfaz.h"
#include "CorpusJugador.h"
#include "CorpusCuerpo.h"
#include "CorpusDatos.h"
#include "Engine/GameInstance.h"
#include "Brushes/SlateRoundedBoxBrush.h"
#include "Styling/CoreStyle.h"
#include "Widgets/SOverlay.h"
#include "Widgets/SBoxPanel.h"
#include "Widgets/Layout/SBorder.h"
#include "Widgets/Layout/SBox.h"
#include "Widgets/Layout/SDPIScaler.h"
#include "Fonts/CompositeFont.h"
#include "Misc/ConfigCacheIni.h"
#include "CoreGlobals.h"
#include "Widgets/Layout/SScrollBox.h"
#include "Widgets/Layout/SSpacer.h"
#include "Widgets/Layout/SWrapBox.h"
#include "Widgets/Text/STextBlock.h"
#include "Widgets/Input/SButton.h"
#include "Widgets/Input/SCheckBox.h"
#include "Widgets/Input/SSlider.h"
#include "Widgets/Input/SEditableTextBox.h"
#include "Widgets/Input/SComboButton.h"
#include "Widgets/Layout/SUniformGridPanel.h"
#include "Widgets/Layout/SScaleBox.h"
#include "Widgets/Images/SImage.h"
#include "Widgets/Notifications/SProgressBar.h"
#include "Widgets/SLeafWidget.h"
#include "Framework/Application/SlateApplication.h"
#include "Fonts/FontMeasure.h"
#include "Rendering/DrawElements.h"
#include "Rendering/SlateRenderer.h"
#include "Rendering/RenderingCommon.h"   // EColorVisionDeficiency
#include "ImageUtils.h"
#include "Misc/Paths.h"

namespace
{
	// FString::ToUpper solo trata ASCII («CIRCULACIóN»); FText usa ICU y respeta tildes y eñes.
	FString Mayus(const FString& S) { return FText::FromString(S).ToUpper().ToString(); }

	// ═════════ Sistema visual (un solo sitio; reglas en unreal/PLAN_INTERFAZ.md) ═════════
	// Ningún color, tamaño de letra ni relleno suelto en el resto del archivo: todo sale de aquí.
	// Los colores son lineales (Slate los pasa a sRGB al pintar); los que el plan da en hexadecimal sRGB van convertidos al lado.

	// ── Paleta ──
	// Vidrio oscuro azulado con borde fino, tinta casi blanca, gris frío para lo secundario y un acento azul clínico.
	const FLinearColor C_PANEL(0.010f, 0.014f, 0.020f, 0.86f);
	const FLinearColor C_PANEL2(0.030f, 0.040f, 0.055f, 1.f);
	const FLinearColor C_BORDE(0.55f, 0.70f, 0.95f, 0.10f);
	const FLinearColor C_TINTA(0.791f, 0.823f, 0.871f);              // #E6EAF0
	const FLinearColor C_GRIS(0.212f, 0.262f, 0.342f);               // #7F8C9E · etiquetas y texto secundario (≈ 5:1 sobre el panel)
	const FLinearColor C_TINTA_OSCURA(0.0033f, 0.0065f, 0.0144f);    // #0B1320 · texto sobre el acento (≈ 7,5:1; el blanco daba 2,46:1)
	const FLinearColor C_ACENTO(0.07f, 0.42f, 0.86f);                // acción principal y selección
	const FLinearColor C_ACENTO_ENCIMA(0.14f, 0.52f, 0.96f), C_ACENTO_PULSADO(0.05f, 0.32f, 0.68f);
	const FLinearColor C_AMBAR(0.871f, 0.352f, 0.051f);              // #F0A040 · medidas, clínica, avisos
	const FLinearColor C_BIEN(0.25f, 0.85f, 0.40f), C_MAL(1.f, 0.40f, 0.35f);   // examen: solo borde e indicación
	const FLinearColor C_BOTON(0.050f, 0.065f, 0.090f, 1.f), C_BOTON_ENCIMA(0.085f, 0.110f, 0.150f, 1.f), C_BOTON_PULSADO(0.030f, 0.040f, 0.055f, 1.f);
	const FLinearColor C_BORDE_BOTON(1.f, 1.f, 1.f, 0.06f), C_BORDE_ENCIMA(0.60f, 0.78f, 1.f, 0.35f);
	const FLinearColor C_FOCO(0.85f, 0.92f, 1.f, 0.95f);             // anillo de foco del teclado
	const FLinearColor C_BARRA(0.212f, 0.262f, 0.342f, 0.55f), C_BARRA_ENCIMA(0.212f, 0.262f, 0.342f, 0.85f);   // deslizadores
	const FLinearColor C_ROLLO(0.212f, 0.262f, 0.342f, 0.50f), C_ROLLO_ENCIMA(0.212f, 0.262f, 0.342f, 0.80f);   // barras de desplazamiento
	const FLinearColor C_MARCA(1.f, 0.651f, 0.074f);                 // #FFD34D · punto de un relieve óseo
	const FLinearColor C_MARCA_LINEA(1.f, 0.651f, 0.074f, 0.75f);
	const FLinearColor C_ROTULO(0.02f, 0.03f, 0.045f, 0.92f);        // fondo de los rótulos sobre el modelo
	const FLinearColor C_SOMBRA_PUNTO(0.f, 0.f, 0.f, 0.8f);
	const FLinearColor C_GONIO_FONDO(0.14f, 0.17f, 0.22f), C_GONIO_ESCALA(0.30f, 0.34f, 0.40f);
	const FLinearColor C_BORDE_MODO(0.14f, 0.52f, 0.96f, 0.55f);     // borde del panel derecho del modo activo (acento, translúcido)
	const FLinearColor C_MENU(0.018f, 0.024f, 0.034f, 0.98f);         // fondo de los menús desplegables (casi opaco: se leen sobre el modelo)
	const FLinearColor C_SEPARADOR(1.f, 1.f, 1.f, 0.08f);             // rayas verticales entre grupos de la barra de disección
	const FLinearColor C_DEGRADADO_FIN(C_PANEL.R, C_PANEL.G, C_PANEL.B, 0.95f);   // pie de la lista de capas: el contenido se funde en el panel
	const FLinearColor C_DEGRADADO_INICIO(C_PANEL.R, C_PANEL.G, C_PANEL.B, 0.f);

	// ── Espaciado (múltiplos de 4) y radios ──
	constexpr float E_1 = 4.f, E_2 = 8.f, E_3 = 12.f, E_4 = 16.f, E_5 = 20.f, E_6 = 24.f;
	constexpr float M_PANTALLA = E_4;     // margen de los paneles al borde de la ventana
	constexpr float R_PANEL = 16.f, R_TARJETA = 10.f, R_BOTON = 8.f;
	const FMargin RELLENO_PANEL(E_5);
	const FMargin RELLENO_BOTON(E_3, E_2);
	constexpr float BOTON_ALTO_MIN = 32.f, BOTON_ANCHO_MIN = 36.f;
	constexpr float HUECO = 6.f;          // entre botones de una fila (InnerSlotPadding)
	// ── Anchos y altos de los paneles (unidades de Slate, dentro del escalador) ──
	constexpr float ANCHO_IZQ = 360.f, ANCHO_FICHA = 400.f, ANCHO_EST = 500.f, ANCHO_MOV = 520.f, ANCHO_BUSCADOR = 460.f;
	constexpr float ANCHO_OPACIDAD = 96.f, ANCHO_PORCENTAJE = 40.f, ANCHO_CORTE = 96.f, ANCHO_PELADO = 96.f;
	constexpr float ALTO_BARRA = 44.f, R_PILDORA = 22.f;   // barra flotante de disección
	constexpr float ALTO_DEGRADADO = 24.f, ALTO_SUBRAYADO = 2.f;
	constexpr float ANCHO_VISTA = 40.f;   // celda de la cruceta de vistas
	constexpr float DUR_MODO = 0.18f;     // el subrayado de la barra de modos tarda 180 ms en cambiar de pestaña
	// ── Fase 3: ficha en bloques, enlaces, examen y animaciones ──
	constexpr float DUR_ENCIMA = 0.10f;   // color de un botón al pasar el ratón
	constexpr float DUR_FUNDIDO = 0.12f;  // fundido cruzado al cambiar de ficha o de entrada de estudio
	constexpr float ANCHO_ROTULO_FICHA = 120.f;   // 104 cortaba «BLUTVERSORGUNG» en alemán   // columna de rótulos de la rejilla Anatomía
	constexpr float ANCHO_FRANJA = 3.f;   // borde izquierdo ámbar de la tarjeta Clínica
	constexpr float ALTO_PROGRESO = 3.f;  // barra de progreso del examen
	constexpr float LADO_LETRA = 28.f;    // celda A/B/C/D de una opción
	constexpr float LADO_SIGNO = 14.f;    // ✓ / ✗ dibujados (sin depender de que la fuente tenga el glifo)
	constexpr float LADO_MARCADOR = 20.f, R_MARCADOR = 6.f;   // marcador de tipo de un grupo de enlaces (inicial del módulo)
	constexpr float ANCHO_BARRA_EJ = 88.f, ANCHO_BARRA_MARCHA = 72.f, ANCHO_TIPO_CONTRACCION = 104.f, ALTO_BARRA_NIVEL = 8.f;
	constexpr int32 ENLACES_POR_TIPO = 3;
	float EscalaAnimGlobal = 1.f;         // «animlenta»: también para lo que no anima SCorpusInterfaz::Tick (fondos de botón)

	// ── Escala tipográfica (pt de Slate) ──
	constexpr float T_GONIO = 32.f, T_TITULO = 18.f, T_SECCION = 13.f, T_CUERPO = 10.5f, T_NOTA = 11.f, T_SECUNDARIO = 10.f, T_ETIQUETA = 9.f;
	constexpr float T_MARCAS = 12.f, T_MARCAS_VARIAS = 10.f, T_BUSCADOR = 12.f, T_MARCA_CORPUS = 22.f;
	enum class EPeso : uint8 { Regular, Media, Negrita };

	const FSlateBrush* Panel() { static const FSlateRoundedBoxBrush B(C_PANEL, R_PANEL, C_BORDE, 1.f); return &B; }
	const FSlateBrush* Panel2() { static const FSlateRoundedBoxBrush B(C_PANEL2, R_BOTON); return &B; }
	const FSlateBrush* Tarjeta() { static const FSlateRoundedBoxBrush B(C_PANEL2, R_TARJETA); return &B; }
	const FSlateBrush* Punto() { static const FSlateRoundedBoxBrush B(FLinearColor::White, 6.f); return &B; }
	const FSlateBrush* Foco() { static const FSlateRoundedBoxBrush B(FLinearColor::Transparent, R_BOTON, C_FOCO, 2.f); return &B; }
	/** Panel derecho del modo activo: el mismo vidrio con el borde teñido de acento. */
	const FSlateBrush* PanelModo() { static const FSlateRoundedBoxBrush B(C_PANEL, R_PANEL, C_BORDE_MODO, 1.f); return &B; }
	/** Barra flotante de disección: píldora (alto 44, radio 22). */
	const FSlateBrush* Pildora() { static const FSlateRoundedBoxBrush B(C_PANEL, R_PILDORA, C_BORDE, 1.f); return &B; }
	const FSlateBrush* PincelSubrayado() { static const FSlateRoundedBoxBrush B(C_ACENTO_ENCIMA, 1.f); return &B; }
	const FSlateBrush* PincelBlanco() { return FCoreStyle::Get().GetBrush("WhiteBrush"); }
	/** Celda de la letra de una opción del examen y marcador de tipo de los enlaces: tarjeta pequeña con borde fino. */
	const FSlateBrush* Celda() { static const FSlateRoundedBoxBrush B(C_PANEL2, R_MARCADOR, C_BORDE_ENCIMA, 1.f); return &B; }
	const FSlateBrush* Franja() { static const FSlateRoundedBoxBrush B(C_AMBAR, ANCHO_FRANJA * 0.5f); return &B; }

	// ── Tipografía: Inter (SIL OFL 1.1) desde Content/Slate/Fuentes; si falta algún archivo, la fuente por defecto ──
	TSharedPtr<const FCompositeFont> FuenteInter()
	{
		static TSharedPtr<FStandaloneCompositeFont> Fuente;
		static bool bProbada = false;
		if (!bProbada)
		{
			bProbada = true;
			const FString Dir = FPaths::ConvertRelativePathToFull(FPaths::ProjectContentDir() / TEXT("Slate/Fuentes"));
			const TPair<FName, const TCHAR*> Pesos[] = { { FName(TEXT("Regular")), TEXT("Inter-Regular.ttf") }, { FName(TEXT("SemiBold")), TEXT("Inter-SemiBold.ttf") }, { FName(TEXT("Bold")), TEXT("Inter-Bold.ttf") } };
			bool bTodas = true;
			for (const auto& P : Pesos) { bTodas &= FPaths::FileExists(Dir / P.Value); }
			if (bTodas)
			{
				Fuente = MakeShared<FStandaloneCompositeFont>();
				for (const auto& P : Pesos) { Fuente->DefaultTypeface.AppendFont(P.Key, Dir / P.Value, EFontHinting::Default, EFontLoadingPolicy::LazyLoad); }
				// lo que Inter no tenga (flechas raras, otros alfabetos) lo pinta la fuente por defecto
				Fuente->FallbackTypeface.Typeface = FCoreStyle::GetDefaultFont()->DefaultTypeface;
				UE_LOG(LogTemp, Display, TEXT("Corpus: tipografía Inter cargada de %s"), *Dir);
			}
			else
			{
				UE_LOG(LogTemp, Warning, TEXT("Corpus: faltan los TTF de Inter en %s; se usa la fuente por defecto"), *Dir);
			}
		}
		return Fuente;
	}

	FSlateFontInfo Letra(float Tam, EPeso Peso = EPeso::Regular)
	{
		const TSharedPtr<const FCompositeFont> Inter = FuenteInter();
		if (Inter.IsValid())
		{
			return FSlateFontInfo(Inter, Tam, Peso == EPeso::Negrita ? FName(TEXT("Bold")) : Peso == EPeso::Media ? FName(TEXT("SemiBold")) : FName(TEXT("Regular")));
		}
		// Roboto por defecto no tiene semi-negrita: «Bold» para los dos pesos fuertes
		return FCoreStyle::GetDefaultFontStyle(Peso == EPeso::Regular ? "Regular" : "Bold", Tam);
	}
	/** Etiqueta en mayúsculas: 9 pt negrita, gris, con algo de espaciado entre letras. */
	FSlateFontInfo LetraEtiqueta() { FSlateFontInfo F = Letra(T_ETIQUETA, EPeso::Negrita); F.LetterSpacing = 60; return F; }

	TSharedRef<STextBlock> Txt(const FString& S, float Tam, const FLinearColor& Col, EPeso Peso = EPeso::Regular)
	{
		return SNew(STextBlock).Text(FText::FromString(S)).Font(Letra(Tam, Peso)).ColorAndOpacity(FSlateColor(Col)).AutoWrapText(true);
	}
	/** Texto de una sola línea (botones, nombres de capa): no se parte; si no cabe, termina en «…» y el nombre completo va en el ToolTip. */
	TSharedRef<STextBlock> TxtLinea(const FString& S, float Tam, const FLinearColor& Col, EPeso Peso = EPeso::Regular)
	{
		return SNew(STextBlock).Text(FText::FromString(S)).Font(Letra(Tam, Peso)).ColorAndOpacity(FSlateColor(Col))
			.OverflowPolicy(ETextOverflowPolicy::Ellipsis).ToolTipText(FText::FromString(S));
	}
	/** Etiqueta de sección (CAPAS, DISECCIÓN, ESTUDIAR…): el texto se pasa sin poner en mayúsculas. */
	TSharedRef<STextBlock> Etiqueta(const FString& S)
	{
		return SNew(STextBlock).Text(FText::FromString(Mayus(S))).Font(LetraEtiqueta()).ColorAndOpacity(FSlateColor(C_GRIS)).AutoWrapText(true);
	}

	// ── Botones: normal, principal (acento con texto oscuro), seleccionado (borde y texto en acento) y respuestas del examen ──
	const FButtonStyle& EstiloBoton(ECorpusBoton Papel)
	{
		static FButtonStyle Normal, Principal, Sel;
		static bool bListo = false;
		if (!bListo)
		{
			bListo = true;
			const auto Llenar = [](FButtonStyle& S, const FLinearColor& N, const FLinearColor& E, const FLinearColor& P, const FLinearColor& Borde, const FLinearColor& BordeEncima, float Grosor)
			{
				S = FCoreStyle::Get().GetWidgetStyle<FButtonStyle>("Button");
				S.SetNormal(FSlateRoundedBoxBrush(N, R_BOTON, Borde, Grosor));
				S.SetHovered(FSlateRoundedBoxBrush(E, R_BOTON, BordeEncima, Grosor));
				S.SetPressed(FSlateRoundedBoxBrush(P, R_BOTON, Borde, Grosor));
				S.SetDisabled(FSlateRoundedBoxBrush(N * FLinearColor(1, 1, 1, 0.4f), R_BOTON));
				S.SetNormalPadding(FMargin(0)); S.SetPressedPadding(FMargin(0, 1, 0, 0));
			};
			Llenar(Normal, C_BOTON, C_BOTON_ENCIMA, C_BOTON_PULSADO, C_BORDE_BOTON, C_BORDE_ENCIMA, 1.f);
			Llenar(Principal, C_ACENTO, C_ACENTO_ENCIMA, C_ACENTO_PULSADO, C_BORDE_ENCIMA, C_FOCO, 1.f);
			Llenar(Sel, C_BOTON, C_BOTON_ENCIMA, C_BOTON_PULSADO, C_ACENTO, C_ACENTO_ENCIMA, 1.5f);
		}
		return Papel == ECorpusBoton::Principal ? Principal : Papel == ECorpusBoton::Seleccionado ? Sel : Normal;
	}
	const FButtonStyle& EstiloRespuesta(bool bBien)
	{
		static FButtonStyle Bien, Mal;
		static bool bListo = false;
		if (!bListo)
		{
			bListo = true;
			for (int32 k = 0; k < 2; ++k)
			{
				FButtonStyle& S = k == 0 ? Bien : Mal;
				const FLinearColor& Borde = k == 0 ? C_BIEN : C_MAL;
				S = EstiloBoton(ECorpusBoton::Normal);
				S.SetNormal(FSlateRoundedBoxBrush(C_BOTON, R_BOTON, Borde, 2.f));
				S.SetHovered(FSlateRoundedBoxBrush(C_BOTON_ENCIMA, R_BOTON, Borde, 2.f));
				S.SetPressed(FSlateRoundedBoxBrush(C_BOTON_PULSADO, R_BOTON, Borde, 2.f));
			}
		}
		return bBien ? Bien : Mal;
	}
	FLinearColor ColorTextoBoton(ECorpusBoton Papel) { return Papel == ECorpusBoton::Principal ? C_TINTA_OSCURA : Papel == ECorpusBoton::Seleccionado ? C_ACENTO_ENCIMA : C_TINTA; }

	/** Fondo animado de un botón: relleno y borde pasan del estado normal al de «encima» en 100 ms (FButtonStyle cambia de pincel
	 *  de golpe y no se puede interpolar). El SButton queda encima con un estilo sin fondo normal ni encima (SinFondo); el pulsado
	 *  y el desactivado los sigue pintando él. El pincel se construye en cada pintado: Slate copia sus datos al encolar el elemento. */
	class SCorpusFondoBoton : public SLeafWidget
	{
	public:
		SLATE_BEGIN_ARGS(SCorpusFondoBoton) {}
		SLATE_END_ARGS()
		void Construct(const FArguments&)
		{
			SetVisibility(EVisibility::HitTestInvisible);
			// repintado garantizado mientras se anima: con la invalidación de Slate, OnPaint no se vuelve a llamar por sí solo
			// durante los 100 ms (la transición se quedaba congelada). Solo invalida cuando el estado no ha llegado a su destino.
			RegisterActiveTimer(0.f, FWidgetActiveTimerDelegate::CreateLambda([this](double, float)
			{
				const TSharedPtr<SButton> B = Boton.Pin();
				const float Meta = (B.IsValid() && B->IsHovered()) ? 1.f : 0.f;
				if (!FMath::IsNearlyEqual(V, Meta)) { Invalidate(EInvalidateWidgetReason::Paint); }
				return EActiveTimerReturnType::Continue;
			}));
		}
		virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D::ZeroVector; }
		TWeakPtr<SButton> Boton;
		const FButtonStyle* Estilo = nullptr;   // el estilo original (estático, como todos los de este archivo)

		virtual int32 OnPaint(const FPaintArgs& Args, const FGeometry& G, const FSlateRect& Recorte, FSlateWindowElementList& Fuera, int32 Capa, const FWidgetStyle& EstiloW, bool bActivo) const override
		{
			const TSharedPtr<SButton> B = Boton.Pin();
			if (!B.IsValid() || !Estilo || !B->IsEnabled()) { return Capa; }
			// avance por tiempo real (no por pintado): si se pinta dos veces en un fotograma no corre el doble
			const double Ahora = FSlateApplication::Get().GetCurrentTime();
			const float Dt = Antes < 0.0 ? 0.f : FMath::Clamp((float)(Ahora - Antes), 0.f, 0.1f);
			Antes = Ahora;
			V = FMath::Clamp(V + (B->IsHovered() ? 1.f : -1.f) * Dt * EscalaAnimGlobal / DUR_ENCIMA, 0.f, 1.f);
			const float E = FMath::InterpEaseOut(0.f, 1.f, V, 2.f);
			// los datos de los dos pinceles se leen una sola vez (el estilo es estático); antes se leían en cada pintado
			if (!bLeido)
			{
				const auto Leer = [](const FSlateBrush& P)
				{
					FPartes R;
					R.bHay = P.GetDrawType() != ESlateBrushDrawType::NoDrawType;
					if (R.bHay)
					{
						R.Relleno = P.TintColor.GetSpecifiedColor();
						R.Borde = P.OutlineSettings.Color.GetSpecifiedColor();
						R.Grosor = P.OutlineSettings.Width;
						R.Radio = (float)P.OutlineSettings.CornerRadii.X;
					}
					return R;
				};
				N = Leer(Estilo->Normal); H = Leer(Estilo->Hovered);
				const bool bN = N.bHay, bH = H.bHay;
				// sin fondo normal (pestañas): se funde desde el de encima con opacidad 0, no desde el negro
				if (!bN) { N = H; N.Relleno.A = 0.f; N.Borde.A = 0.f; }
				if (!bH) { H = N; H.Relleno.A = 0.f; H.Borde.A = 0.f; }
				bNada = !bN && !bH;
				bLeido = true;
			}
			if (bNada) { return Capa; }
			const FLinearColor Tinte = EstiloW.GetColorAndOpacityTint();
			// el borde de un pincel redondeado no se multiplica por el tinte: se le aplica a mano la opacidad del panel
			FLinearColor Borde = FMath::Lerp(N.Borde, H.Borde, E);
			Borde.A *= Tinte.A;
			const FSlateRoundedBoxBrush Pincel(FLinearColor::White, FMath::Max(N.Radio, H.Radio), Borde, FMath::Lerp(N.Grosor, H.Grosor, E));
			FSlateDrawElement::MakeBox(Fuera, Capa, G.ToPaintGeometry(), &Pincel, ESlateDrawEffect::None, FMath::Lerp(N.Relleno, H.Relleno, E) * Tinte);
			return Capa;
		}
	private:
		struct FPartes { FLinearColor Relleno = FLinearColor::Transparent, Borde = FLinearColor::Transparent; float Grosor = 0.f, Radio = 0.f; bool bHay = false; };
		mutable float V = 0.f;
		mutable double Antes = -1.0;
		mutable FPartes N, H;
		mutable bool bLeido = false, bNada = false;
	};

	/** Copia del estilo sin fondo normal ni encima (los pinta SCorpusFondoBoton). Una por estilo, guardada para siempre. */
	const FButtonStyle& SinFondo(const FButtonStyle& S)
	{
		static TMap<const FButtonStyle*, TUniquePtr<FButtonStyle>> Hechos;
		if (const TUniquePtr<FButtonStyle>* Ya = Hechos.Find(&S)) { return **Ya; }
		TUniquePtr<FButtonStyle> Nuevo = MakeUnique<FButtonStyle>(S);
		Nuevo->SetNormal(FSlateNoResource());
		Nuevo->SetHovered(FSlateNoResource());
		const FButtonStyle& R = *Nuevo;
		Hechos.Add(&S, MoveTemp(Nuevo));
		return R;
	}

	/** Envuelve un botón con su tamaño mínimo (32 × 36) y el anillo de foco: solo se ve cuando el foco llegó con el teclado.
	 *  Con Estilo (el que lleva el botón), el fondo pasa al de «encima» con una transición de 100 ms. */
	TSharedRef<SWidget> ConFoco(const TSharedRef<SButton>& B, const FButtonStyle* Estilo = nullptr)
	{
		const TWeakPtr<SButton> W(B);
		TSharedRef<SOverlay> Capas = SNew(SOverlay);
		if (Estilo)
		{
			B->SetButtonStyle(&SinFondo(*Estilo));
			TSharedRef<SCorpusFondoBoton> Fondo = SNew(SCorpusFondoBoton);
			Fondo->Boton = W;
			Fondo->Estilo = Estilo;
			Capas->AddSlot()[ Fondo ];
		}
		Capas->AddSlot()[ B ];
		Capas->AddSlot()
		[
			SNew(SImage).Image(Foco())
			.Visibility_Lambda([W]()
			{
				const TSharedPtr<SButton> P = W.Pin();
				const TOptional<EFocusCause> Causa = P.IsValid() ? P->HasAnyUserFocus() : TOptional<EFocusCause>();
				return (Causa.IsSet() && Causa.GetValue() != EFocusCause::Mouse) ? EVisibility::HitTestInvisible : EVisibility::Hidden;
			})
		];
		return SNew(SBox).MinDesiredHeight(BOTON_ALTO_MIN).MinDesiredWidth(BOTON_ANCHO_MIN)[ Capas ];
	}

	/** Fila ancha pulsable (resultado del buscador, enlace a Estudiar, entrada de una lista, opción de una pregunta). */
	TSharedRef<SWidget> BotonFila(const TSharedRef<SWidget>& Contenido, TFunction<void()> Accion, const FButtonStyle* Estilo = nullptr)
	{
		const FButtonStyle* S = Estilo ? Estilo : &EstiloBoton(ECorpusBoton::Normal);
		return ConFoco(SNew(SButton).ButtonStyle(S).ContentPadding(RELLENO_BOTON).HAlign(HAlign_Fill)
			.OnClicked_Lambda([Accion]() { Accion(); return FReply::Handled(); })
			[ Contenido ], S);
	}

	/** ✓ o ✗ dibujados con líneas (no dependen de que Inter o la fuente de reserva tengan el glifo). Verde o rojo del examen. */
	class SCorpusSigno : public SLeafWidget
	{
	public:
		SLATE_BEGIN_ARGS(SCorpusSigno) : _Bien(true) {}
			SLATE_ARGUMENT(bool, Bien)
		SLATE_END_ARGS()
		void Construct(const FArguments& A) { bBien = A._Bien; SetVisibility(EVisibility::HitTestInvisible); }
		virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(LADO_SIGNO, LADO_SIGNO); }
		virtual int32 OnPaint(const FPaintArgs& Args, const FGeometry& G, const FSlateRect& Recorte, FSlateWindowElementList& Fuera, int32 Capa, const FWidgetStyle& EstiloW, bool bActivo) const override
		{
			const FVector2D Tam = G.GetLocalSize();
			const FVector2f T((float)Tam.X, (float)Tam.Y);
			const FLinearColor Col = (bBien ? C_BIEN : C_MAL) * EstiloW.GetColorAndOpacityTint();
			const auto Linea = [&](const TArray<FVector2f>& P) { FSlateDrawElement::MakeLines(Fuera, Capa, G.ToPaintGeometry(), P, ESlateDrawEffect::None, Col, true, 2.f); };
			if (bBien) { Linea({ FVector2f(0.12f * T.X, 0.55f * T.Y), FVector2f(0.40f * T.X, 0.82f * T.Y), FVector2f(0.90f * T.X, 0.20f * T.Y) }); }
			else
			{
				Linea({ FVector2f(0.18f * T.X, 0.18f * T.Y), FVector2f(0.82f * T.X, 0.82f * T.Y) });
				Linea({ FVector2f(0.82f * T.X, 0.18f * T.Y), FVector2f(0.18f * T.X, 0.82f * T.Y) });
			}
			return Capa;
		}
	private:
		bool bBien = true;
	};

	/** Raya horizontal de 1 px entre bloques de la ficha, con 16 px de aire arriba y abajo. */
	TSharedRef<SWidget> SeparadorH()
	{
		return SNew(SBox).HeightOverride(1.f).Padding(0)[ SNew(SImage).Image(PincelBlanco()).ColorAndOpacity(C_SEPARADOR) ];
	}
	/** Cabecera de sección (etiqueta en mayúsculas) con su aire: una sola implementación para ficha, estudio y técnica. */
	void Seccion(const TSharedPtr<SVerticalBox>& Caja, const FString& Texto, float Arriba = E_3)
	{
		if (Caja.IsValid()) { Caja->AddSlot().AutoHeight().Padding(0, Arriba, 0, E_1)[ Etiqueta(Texto) ]; }
	}
	/** Plantilla traducida con {0} y {1} («Pregunta {0} de {1}»): cada idioma pone las cifras donde le toca. */
	FString Plantilla(const FString& S, int32 A, int32 B = 0)
	{
		return S.Replace(TEXT("{0}"), *FString::FromInt(A)).Replace(TEXT("{1}"), *FString::FromInt(B));
	}
	/** Barra de progreso de 3 px en acento sobre una pista tenue. */
	TSharedRef<SWidget> BarraProgreso(float P)
	{
		P = FMath::Clamp(P, 0.f, 1.f);
		return SNew(SBox).HeightOverride(ALTO_PROGRESO)
		[
			SNew(SHorizontalBox)
			+ SHorizontalBox::Slot().FillWidth(P)[ SNew(SImage).Image(PincelBlanco()).ColorAndOpacity(C_ACENTO_ENCIMA) ]
			+ SHorizontalBox::Slot().FillWidth(1.f - P)[ SNew(SImage).Image(PincelBlanco()).ColorAndOpacity(C_SEPARADOR) ]
		];
	}
	/** Marcador de tipo de un grupo de enlaces: la inicial del módulo (Glosario → G) en una celda; texto, sin iconos. */
	TSharedRef<SWidget> Marcador(const FString& NombreModulo)
	{
		return SNew(SBox).WidthOverride(LADO_MARCADOR).HeightOverride(LADO_MARCADOR)
		[
			SNew(SBorder).BorderImage(Celda()).Padding(0).HAlign(HAlign_Center).VAlign(VAlign_Center)
			[ SNew(STextBlock).Text(FText::FromString(Mayus(NombreModulo.Left(1)))).Font(Letra(T_ETIQUETA, EPeso::Negrita)).ColorAndOpacity(FSlateColor(C_TINTA)) ]
		];
	}
	/** Fila de la leyenda muscular (marcha y ejercicio): nombre, barra de intensidad del instante y tipo de contracción de la fase.
	 *  Nivel decide el color del nombre; Relleno, lo que se llena la barra (la marcha la escala sobre 0,6). */
	TSharedRef<SWidget> FilaGrupoMuscular(const FString& Nombre, const FString& Ayuda, float AnchoBarra, TFunction<float()> Nivel, TFunction<float()> Relleno, TFunction<FLinearColor()> Color, TFunction<FText()> Tipo)
	{
		return SNew(SHorizontalBox)
			+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)
			[
				// en francés y alemán los nombres son largos: se parten en dos líneas en lugar de empujar la barra fuera del panel
				SNew(STextBlock).Font(Letra(T_SECUNDARIO)).Text(FText::FromString(Nombre)).ToolTipText(FText::FromString(Ayuda)).AutoWrapText(true)
				.ColorAndOpacity_Lambda([Nivel]() { return FSlateColor(Nivel() > 0.05f ? C_TINTA : C_GRIS); })
			]
			+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(E_2, 0)
			[
				SNew(SBox).WidthOverride(AnchoBarra).HeightOverride(ALTO_BARRA_NIVEL)
				[
					SNew(SProgressBar).FillImage(PincelBlanco()).BorderPadding(FVector2D::ZeroVector)   // relleno blanco: el color es el de la actividad
					.Percent_Lambda([Relleno]() { return TOptional<float>(FMath::Clamp(Relleno(), 0.f, 1.f)); })
					.FillColorAndOpacity_Lambda([Color]() { return FSlateColor(Color()); })
				]
			]
			+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)
			[
				SNew(SBox).WidthOverride(ANCHO_TIPO_CONTRACCION)
				[
					// «Konzentrisch», «Isométrique»: si no cabe, termina en «…» y el texto entero va en la ayuda
					SNew(STextBlock).Font(Letra(T_SECUNDARIO)).ColorAndOpacity(FSlateColor(C_GRIS)).OverflowPolicy(ETextOverflowPolicy::Ellipsis)
					.Text_Lambda([Tipo]() { return Tipo(); })
					.ToolTipText_Lambda([Tipo]() { return Tipo(); })
				]
			];
	}

	// ── Casilla, deslizador, campo de texto y barras de desplazamiento ──
	const FCheckBoxStyle& EstiloCasilla()
	{
		static FCheckBoxStyle S;
		static bool bListo = false;
		if (!bListo)
		{
			bListo = true;
			S = FCoreStyle::Get().GetWidgetStyle<FCheckBoxStyle>("Checkbox");   // conserva la marca de verificación del motor
			const FVector2f Lado(18.f, 18.f);
			S.SetBackgroundImage(FSlateRoundedBoxBrush(FLinearColor::Transparent, 4.f, C_GRIS, 1.5f, Lado));
			S.SetBackgroundHoveredImage(FSlateRoundedBoxBrush(C_BOTON_ENCIMA, 4.f, C_TINTA, 1.5f, Lado));
			S.SetBackgroundPressedImage(FSlateRoundedBoxBrush(C_BOTON_PULSADO, 4.f, C_TINTA, 1.5f, Lado));
			S.CheckedImage.TintColor = FSlateColor(C_ACENTO_ENCIMA);
			S.CheckedHoveredImage.TintColor = FSlateColor(C_ACENTO_ENCIMA);
			S.CheckedPressedImage.TintColor = FSlateColor(C_ACENTO);
			S.SetPadding(FMargin(E_2, 0.f, 0.f, 0.f));
		}
		return S;
	}
	const FSliderStyle& EstiloDeslizador()
	{
		static FSliderStyle S;
		static bool bListo = false;
		if (!bListo)
		{
			bListo = true;
			S = FCoreStyle::Get().GetWidgetStyle<FSliderStyle>("Slider");
			S.SetNormalBarImage(FSlateRoundedBoxBrush(C_BARRA, 2.f));
			S.SetHoveredBarImage(FSlateRoundedBoxBrush(C_BARRA_ENCIMA, 2.f));
			S.SetDisabledBarImage(FSlateRoundedBoxBrush(C_BARRA * FLinearColor(1, 1, 1, 0.5f), 2.f));
			S.SetNormalThumbImage(FSlateRoundedBoxBrush(C_TINTA, 7.f, FVector2f(14.f, 14.f)));
			S.SetHoveredThumbImage(FSlateRoundedBoxBrush(FLinearColor::White, 7.f, C_ACENTO_ENCIMA, 2.f, FVector2f(14.f, 14.f)));
			S.SetDisabledThumbImage(FSlateRoundedBoxBrush(C_GRIS, 7.f, FVector2f(14.f, 14.f)));
			S.SetBarThickness(4.f);
		}
		return S;
	}
	const FScrollBarStyle& EstiloRollo()
	{
		static FScrollBarStyle S;
		static bool bListo = false;
		if (!bListo)
		{
			bListo = true;
			S = FCoreStyle::Get().GetWidgetStyle<FScrollBarStyle>("ScrollBar");
			S.SetVerticalBackgroundImage(FSlateNoResource()).SetHorizontalBackgroundImage(FSlateNoResource());
			S.SetVerticalTopSlotImage(FSlateNoResource()).SetVerticalBottomSlotImage(FSlateNoResource());
			S.SetHorizontalTopSlotImage(FSlateNoResource()).SetHorizontalBottomSlotImage(FSlateNoResource());
			S.SetNormalThumbImage(FSlateRoundedBoxBrush(C_ROLLO, 3.f));
			S.SetHoveredThumbImage(FSlateRoundedBoxBrush(C_ROLLO_ENCIMA, 3.f));
			S.SetDraggedThumbImage(FSlateRoundedBoxBrush(C_ROLLO_ENCIMA, 3.f));
			S.SetThickness(6.f);
		}
		return S;
	}
	const FEditableTextBoxStyle& EstiloCampo()
	{
		static FEditableTextBoxStyle S;
		static bool bListo = false;
		if (!bListo)
		{
			bListo = true;
			S = FCoreStyle::Get().GetWidgetStyle<FEditableTextBoxStyle>("NormalEditableTextBox");
			S.SetBackgroundImageNormal(FSlateRoundedBoxBrush(C_PANEL2, R_BOTON, C_BORDE_BOTON, 1.f));
			S.SetBackgroundImageHovered(FSlateRoundedBoxBrush(C_PANEL2, R_BOTON, C_BORDE_ENCIMA, 1.f));
			S.SetBackgroundImageFocused(FSlateRoundedBoxBrush(C_PANEL2, R_BOTON, C_FOCO, 2.f));
			S.SetBackgroundImageReadOnly(FSlateRoundedBoxBrush(C_PANEL2, R_BOTON));
			S.SetBackgroundColor(FSlateColor(FLinearColor::White));   // el color ya va en los pinceles
			S.SetForegroundColor(FSlateColor(C_TINTA)).SetFocusedForegroundColor(FSlateColor(C_TINTA));   // la ayuda sale de este color con poca opacidad: gris
			S.SetFont(Letra(T_BUSCADOR));
			S.SetPadding(FMargin(E_3, E_2));
			S.SetScrollBarStyle(EstiloRollo());
		}
		return S;
	}
	const FVector2f GROSOR_ROLLO(6.f, 6.f);

	/** Pestañas (barra de modos) y cabeceras de grupo: sin fondo; al pasar el ratón, el del botón. */
	const FButtonStyle& EstiloPestana()
	{
		static FButtonStyle S;
		static bool bListo = false;
		if (!bListo)
		{
			bListo = true;
			S = EstiloBoton(ECorpusBoton::Normal);
			S.SetNormal(FSlateNoResource());
			S.SetHovered(FSlateRoundedBoxBrush(C_BOTON_ENCIMA, R_BOTON));
			S.SetPressed(FSlateRoundedBoxBrush(C_BOTON_PULSADO, R_BOTON));
			S.SetDisabled(FSlateNoResource());
		}
		return S;
	}
	/** Menús desplegables (idioma, ajustes): el botón es uno normal; el menú, una tarjeta casi opaca con borde claro. */
	const FComboButtonStyle& EstiloMenu()
	{
		static FComboButtonStyle S;
		static bool bListo = false;
		if (!bListo)
		{
			bListo = true;
			S = FCoreStyle::Get().GetWidgetStyle<FComboButtonStyle>("ComboButton");
			S.SetButtonStyle(EstiloBoton(ECorpusBoton::Normal));
			S.SetDownArrowImage(FSlateNoResource());   // la flecha es el chevrón de texto (Chevron), con la tipografía de la interfaz
			S.SetMenuBorderBrush(FSlateRoundedBoxBrush(C_MENU, R_TARJETA, C_BORDE_ENCIMA, 1.f));
			S.SetMenuBorderPadding(FMargin(E_2));
			S.SetContentPadding(RELLENO_BOTON);
			S.SetShadowColorAndOpacity(FLinearColor::Transparent);
		}
		return S;
	}
	/** «›» de Inter: hacia la derecha (plegado) o girado 90° hacia abajo (abierto, menú). Sin recursos de iconos. */
	TSharedRef<SWidget> Chevron(bool bAbajo, const FLinearColor& Col)
	{
		return SNew(STextBlock).Text(FText::FromString(TEXT("›"))).Font(Letra(T_SECCION, EPeso::Media)).ColorAndOpacity(FSlateColor(Col))
			.RenderTransformPivot(FVector2D(0.5f, 0.5f))
			.RenderTransform(bAbajo ? TOptional<FSlateRenderTransform>(FSlateRenderTransform(FQuat2f(FMath::DegreesToRadians(90.f)))) : TOptional<FSlateRenderTransform>());
	}
	/** Raya vertical entre grupos de botones de la barra de disección. */
	TSharedRef<SWidget> Separador()
	{
		return SNew(SBox).WidthOverride(1.f).HeightOverride(20.f)[ SNew(SImage).Image(PincelBlanco()).ColorAndOpacity(C_SEPARADOR) ];
	}

	// Pelar capas como nivel: 0 todos los músculos · 1 sin los superficiales · 2 sin superficiales ni intermedios (los profundos
	// quedan siempre; para quitar todos los músculos está la casilla de su capa). Usa PelarProfundidad (extras.json → dep).
	int32 NivelPelado(const ACorpusCuerpo* Cu)
	{
		if (!Cu) { return 0; }
		return Cu->ProfundidadOculta(TEXT("i")) ? 2 : Cu->ProfundidadOculta(TEXT("s")) ? 1 : 0;
	}
	void PonerPelado(ACorpusCuerpo* Cu, int32 Nivel)
	{
		if (!Cu) { return; }
		Nivel = FMath::Clamp(Nivel, 0, 2);
		// solo lo que cambia: cada PelarProfundidad avisa del cambio de capas y la lista de capas se rehace entera
		const auto Pon = [Cu](const TCHAR* P, bool bOcultar) { if (Cu->ProfundidadOculta(P) != bOcultar) { Cu->PelarProfundidad(P, bOcultar); } };
		Pon(TEXT("s"), Nivel >= 1);
		Pon(TEXT("i"), Nivel >= 2);
		Pon(TEXT("p"), false);
	}
	const TCHAR* const NOMBRES_PELADO[3] = { TEXT("Superficiales"), TEXT("Intermedios"), TEXT("Profundos") };

	/** Curva de escala por el lado corto de la ventana (px): 720 → 0,9 · 1080 → 1,0 · 1440 → 1,25 · 2160 → 1,6. Fuera, proporcional. */
	float EscalaPorLado(float Lado)
	{
		static const FVector2f P[] = { {720.f, 0.9f}, {1080.f, 1.0f}, {1440.f, 1.25f}, {2160.f, 1.6f} };
		if (Lado <= P[0].X) { return FMath::Max(0.5f, P[0].Y * Lado / P[0].X); }
		for (int32 i = 1; i < (int32)UE_ARRAY_COUNT(P); ++i)
		{
			if (Lado <= P[i].X) { return FMath::Lerp(P[i - 1].Y, P[i].Y, (Lado - P[i - 1].X) / (P[i].X - P[i - 1].X)); }
		}
		return P[3].Y * Lado / P[3].X;
	}
	// Configuración del usuario (GameUserSettings.ini, no se sube a Git): «Tamaño del texto»
	const TCHAR* INI_SECCION = TEXT("CorpusAtlas.Interfaz");
	const TCHAR* INI_TAM_TEXTO = TEXT("TamTexto");
	const TCHAR* INI_VISION = TEXT("VisionColor");   // 0 normal · 1 deuteranopía · 2 protanopía · 3 tritanopía
	const TCHAR* const NOMBRES_VISION[4] = { TEXT("Normal"), TEXT("Deuteranopía"), TEXT("Protanopía"), TEXT("Tritanopía") };
	constexpr float ANCHO_MIN_PANELES = 1320.f;   // capas + buscador + ficha sin pisarse (unidades de Slate)
}

// ───────── Marcas sobre el modelo (relieves óseos) ─────────
// Un punto amarillo sobre cada relieve y su nombre. Con una sola marca, el rótulo va al lado; con varias, los rótulos se
// ordenan en dos columnas a los lados del hueso, unidos a su punto por una línea (como en una lámina de atlas), para que
// no se pisen. Se dibuja en la interfaz, encima del modelo (la web también las pinta sin prueba de profundidad).
class SCorpusMarcas : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SCorpusMarcas) {}
	SLATE_END_ARGS()
	void Construct(const FArguments&) { SetVisibility(EVisibility::HitTestInvisible); }
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D::ZeroVector; }

	TWeakObjectPtr<ACorpusJugador> Jugador;
	TArray<TPair<FVector, FString>> Puntos;   // punto del mundo y rótulo
	// Zona libre entre los paneles (unidades de Slate, ya escaladas): la pone SCorpusInterfaz::Tick con la geometría real
	double LimIzq = 360.0, LimDer = 430.0, LimArriba = 74.0;   // borde derecho del panel izquierdo · ancho ocupado a la derecha · bajo el buscador

	virtual int32 OnPaint(const FPaintArgs& Args, const FGeometry& G, const FSlateRect& Recorte, FSlateWindowElementList& Fuera, int32 Capa, const FWidgetStyle& Estilo, bool bActivo) const override
	{
		const ACorpusJugador* J = Jugador.Get();
		const ACorpusCuerpo* Cu = J ? J->Cuerpo() : nullptr;
		int32 VX = 0, VY = 0;
		if (J) { J->GetViewportSize(VX, VY); }
		if (!Cu || Puntos.Num() == 0 || VX < 2 || VY < 2 || Cu->HayPostura()) { return Capa; }   // las marcas son de reposo
		const FVector2D Tam = G.GetLocalSize();
		const FVector2D Esc(Tam.X / VX, Tam.Y / VY);
		const FSlateFontInfo Fuente = Letra(Puntos.Num() == 1 ? T_MARCAS : T_MARCAS_VARIAS, EPeso::Negrita);
		const TSharedRef<FSlateFontMeasure> Medir = FSlateApplication::Get().GetRenderer()->GetFontMeasureService();

		struct FM { FVector2D P, T; FString S; };   // punto, tamaño del texto y texto
		TArray<FM> Ms;
		for (const auto& Par : Puntos)
		{
			FVector2D Px;
			if (!J->ProjectWorldLocationToScreen(Par.Key, Px)) { continue; }
			Ms.Add({ Px * Esc, FVector2D(Medir->Measure(Par.Value, Fuente)), Par.Value });
		}
		if (Ms.Num() == 0) { return Capa; }
		const auto Rotulo = [&](const FM& M, const FVector2D& Pos)   // Pos = esquina superior izquierda del rótulo
		{
			const FVector2D Caja = M.T + FVector2D(E_3, E_2);
			FSlateDrawElement::MakeBox(Fuera, Capa + 1, G.ToPaintGeometry(Caja, FSlateLayoutTransform(Pos)), Panel2(), ESlateDrawEffect::None, C_ROTULO);   // el color pasado sustituye al del pincel
			FSlateDrawElement::MakeText(Fuera, Capa + 2, G.ToPaintGeometry(M.T, FSlateLayoutTransform(Pos + FVector2D(E_3 * 0.5f, E_1))), M.S, Fuente, ESlateDrawEffect::None, C_TINTA);
		};
		const auto Punto8 = [&](const FVector2D& P)
		{
			FSlateDrawElement::MakeBox(Fuera, Capa + 3, G.ToPaintGeometry(FVector2D(12, 12), FSlateLayoutTransform(P - FVector2D(6, 6))), Punto(), ESlateDrawEffect::None, C_SOMBRA_PUNTO);
			FSlateDrawElement::MakeBox(Fuera, Capa + 4, G.ToPaintGeometry(FVector2D(8, 8), FSlateLayoutTransform(P - FVector2D(4, 4))), Punto(), ESlateDrawEffect::None, C_MARCA);
		};
		if (Ms.Num() == 1)
		{
			Punto8(Ms[0].P);
			Rotulo(Ms[0], Ms[0].P + FVector2D(E_4, -Ms[0].T.Y * 0.5 - E_1));
			return Capa + 4;
		}
		// dos columnas: a la izquierda los puntos de la mitad izquierda del hueso en pantalla, a la derecha los demás
		double MinX = Ms[0].P.X, MaxX = Ms[0].P.X;
		TArray<double> Xs;
		for (const FM& M : Ms) { MinX = FMath::Min(MinX, M.P.X); MaxX = FMath::Max(MaxX, M.P.X); Xs.Add(M.P.X); }
		Xs.Sort();
		const double Medio = Xs[Xs.Num() / 2];
		const double Paso = Ms[0].T.Y + 10.0;
		for (int32 Lado = 0; Lado < 2; ++Lado)
		{
			TArray<const FM*> Col;
			for (const FM& M : Ms) { if ((M.P.X < Medio) == (Lado == 0)) { Col.Add(&M); } }
			if (Col.Num() == 0) { continue; }
			Col.Sort([](const FM& A, const FM& B) { return A.P.Y < B.P.Y; });
			// alturas: cada rótulo a la altura de su punto si cabe; si no, debajo del anterior. Luego se centra la columna.
			TArray<double> Ys;
			double Suma = 0, SumaP = 0;
			for (int32 i = 0; i < Col.Num(); ++i) { Ys.Add(i == 0 ? Col[i]->P.Y : FMath::Max(Col[i]->P.Y, Ys[i - 1] + Paso)); Suma += Ys[i]; SumaP += Col[i]->P.Y; }
			double Corr = (SumaP - Suma) / Col.Num();
			Corr = FMath::Clamp(Corr, LimArriba - Ys[0], FMath::Max(LimArriba - Ys[0], Tam.Y - Paso - Ys.Last()));   // por debajo del buscador
			// las columnas no se meten bajo los paneles: el rótulo más ancho de cada columna cabe entero entre el panel y el modelo
			double AnchoCol = 0;
			for (const FM* M : Col) { AnchoCol = FMath::Max(AnchoCol, M->T.X + E_3); }
			const double XCol = Lado == 0 ? FMath::Max(MinX - 70.0, LimIzq + AnchoCol) : FMath::Min(MaxX + 70.0, Tam.X - LimDer - AnchoCol);
			for (int32 i = 0; i < Col.Num(); ++i)
			{
				const FM& M = *Col[i];
				const double Y = Ys[i] + Corr;
				const FVector2D Pos(Lado == 0 ? XCol - M.T.X - E_3 : XCol, Y - M.T.Y * 0.5 - E_1);
				const FVector2D Ancla(XCol, Y);
				FSlateDrawElement::MakeLines(Fuera, Capa, G.ToPaintGeometry(), TArray<FVector2f>({ FVector2f(M.P), FVector2f(Ancla) }), ESlateDrawEffect::None, C_MARCA_LINEA, true, 1.2f);
				Rotulo(M, Pos);
				Punto8(M.P);
			}
		}
		return Capa + 4;
	}
};

// ───────── Goniómetro en pantalla ─────────
// Semicírculo graduado: brazo fijo a 0°, brazo móvil en el ángulo actual, arco recorrido en color y el tope del rango marcado.
class SCorpusGonio : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SCorpusGonio) {}
	SLATE_END_ARGS()
	void Construct(const FArguments&) { SetVisibility(EVisibility::HitTestInvisible); }
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(210.0, 118.0); }
	TWeakObjectPtr<ACorpusCuerpo> Cuerpo;
	mutable float Suave = -1.f;

	virtual int32 OnPaint(const FPaintArgs& Args, const FGeometry& G, const FSlateRect& Recorte, FSlateWindowElementList& Fuera, int32 Capa, const FWidgetStyle& Estilo, bool bActivo) const override
	{
		const ACorpusCuerpo* Cu = Cuerpo.Get();
		if (!Cu || Cu->Rango() < 0) { return Capa; }
		const float Max = FMath::Max(Cu->GradosMax(), 1.f), Meta = FMath::Clamp(Cu->Grados(), 0.f, Max);
		// la aguja sigue al ángulo con un pequeño retardo amortiguado (al saltar con el deslizador no da un salto seco)
		const float Dt = FMath::Min((float)FSlateApplication::Get().GetDeltaTime(), 0.1f);
		Suave = (Suave < 0.f || FMath::Abs(Meta - Suave) > Max) ? Meta : FMath::Lerp(Suave, Meta, 1.f - FMath::Exp(-16.f * Dt));
		const float Ang = Suave;
		const FVector2D Tam = G.GetLocalSize();
		const FVector2f C((float)Tam.X * 0.5f, (float)Tam.Y - 12.f);
		const float R = FMath::Min((float)Tam.X * 0.5f - 8.f, (float)Tam.Y - 22.f);
		const auto En = [&](float Grados, float Radio) { const float A = FMath::DegreesToRadians(Grados); return C + FVector2f(FMath::Cos(A), -FMath::Sin(A)) * Radio; };
		const auto Arco = [&](float A0, float A1, float Radio, const FLinearColor& Col, float Grosor, int32 L)
		{
			TArray<FVector2f> P;
			const int32 N = FMath::Max(2, FMath::CeilToInt(FMath::Abs(A1 - A0) / 3.f) + 1);
			for (int32 k = 0; k < N; ++k) { P.Add(En(FMath::Lerp(A0, A1, (float)k / (N - 1)), Radio)); }
			FSlateDrawElement::MakeLines(Fuera, L, G.ToPaintGeometry(), P, ESlateDrawEffect::None, Col, true, Grosor);
		};
		const auto Linea = [&](const FVector2f& A, const FVector2f& B, const FLinearColor& Col, float Grosor, int32 L)
		{
			FSlateDrawElement::MakeLines(Fuera, L, G.ToPaintGeometry(), TArray<FVector2f>({ A, B }), ESlateDrawEffect::None, Col, true, Grosor);
		};
		const FLinearColor& Gris = C_GONIO_ESCALA;
		const FLinearColor& Naranja = C_AMBAR;
		Arco(0.f, 180.f, R, C_GONIO_FONDO, 2.f, Capa);                                 // transportador entero
		for (int32 g = 0; g <= 180; g += 15) { Linea(En((float)g, R - (g % 45 == 0 ? 10.f : 5.f)), En((float)g, R), Gris, 1.f, Capa); }
		Arco(0.f, Max, R, Gris, 5.f, Capa + 1);                                        // rango de este movimiento
		Arco(0.f, Ang, R, Naranja, 5.f, Capa + 2);                                     // recorrido
		Linea(En(Max, R - 14.f), En(Max, R + 6.f), C_TINTA, 2.f, Capa + 2);             // tope
		Linea(C, En(0.f, R - 4.f), C_GRIS, 3.f, Capa + 2);                              // brazo fijo
		Linea(C, En(Ang, R - 4.f), C_TINTA, 3.5f, Capa + 3);                            // brazo móvil
		FSlateDrawElement::MakeBox(Fuera, Capa + 4, G.ToPaintGeometry(FVector2D(12, 12), FSlateLayoutTransform(FVector2D(C) - FVector2D(6, 6))), Punto(), ESlateDrawEffect::None, Naranja);
		return Capa + 4;
	}
};

// ───────── Gráficas de la marcha ─────────
// Cuatro filas (cadera, rodilla y tobillo en el plano sagital; aducción de cadera y tronco en el frontal) con la curva del
// patrón puesto en ámbar, la marcha normal en gris para comparar, la raya del despegue (60 %) y el instante actual. Las curvas
// salen de los datos (movimiento.json → marcha.patrones[i].curvas, tools/unreal/marcha_curvas.js); aquí solo se dibujan.
class SCorpusGraficaMarcha : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SCorpusGraficaMarcha) {}
	SLATE_END_ARGS()
	void Construct(const FArguments&) { SetVisibility(EVisibility::HitTestInvisible); }
	static constexpr float ALTO_FILA = 64.f, ANCHO_ROTULO = 4.f, ANCHO_VALOR = 44.f;   // el rótulo va encima de cada fila
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(440.0, ALTO_FILA * 4.0); }
	TWeakObjectPtr<ACorpusCuerpo> Cuerpo;
	TWeakObjectPtr<UCorpusDatos> Datos;

	virtual int32 OnPaint(const FPaintArgs& Args, const FGeometry& G, const FSlateRect& Recorte, FSlateWindowElementList& Fuera, int32 Capa, const FWidgetStyle& Estilo, bool bActivo) const override
	{
		const ACorpusCuerpo* Cu = Cuerpo.Get(); const UCorpusDatos* D = Datos.Get();
		if (!Cu || !D || !D->PatronesMarcha().IsValidIndex(Cu->PatronMarcha())) { return Capa; }
		const FCorpusPatronMarcha& P = D->PatronesMarcha()[Cu->PatronMarcha()];
		const FCorpusPatronMarcha* N = D->PatronesMarcha().FindByPredicate([](const FCorpusPatronMarcha& X) { return X.Id == TEXT("normal"); });
		if (N == &P) { N = nullptr; }
		const float Ciclo = Cu->CicloDeMarcha();
		const FLinearColor C_SEGUNDA(0.45f, 0.72f, 1.f);   // tronco, en la fila frontal
		struct FFila { const TCHAR* Rotulo; const TCHAR* A; const TCHAR* B; float Min, Max; };
		static const FFila Filas[] = {
			{ TEXT("Cadera"), TEXT("cadera"), nullptr, -20.f, 50.f },
			{ TEXT("Rodilla"), TEXT("rodilla"), nullptr, -10.f, 90.f },
			{ TEXT("Tobillo"), TEXT("tobillo"), nullptr, -30.f, 20.f },
			{ TEXT("Frontal: aducción de cadera · tronco"), TEXT("cadera_frontal"), TEXT("tronco"), -20.f, 20.f } };
		const FVector2D Tam = G.GetLocalSize();
		const float X0 = ANCHO_ROTULO, X1 = (float)Tam.X - ANCHO_VALOR;
		const FSlateFontInfo Fuente = Letra(T_ETIQUETA, EPeso::Media), FuenteValor = Letra(T_SECUNDARIO, EPeso::Negrita);
		const auto Texto = [&](const FString& S, const FVector2D& Pos, const FSlateFontInfo& F, const FLinearColor& Col, int32 L)
		{
			FSlateDrawElement::MakeText(Fuera, L, G.ToPaintGeometry(FVector2D(320.f, 16.f), FSlateLayoutTransform(Pos)), S, F, ESlateDrawEffect::None, Col);
		};
		const auto Valor = [](const TArray<float>& C, float Pct)   // interpolado y cíclico
		{
			if (C.Num() == 0) { return 0.f; }
			const float X = Pct / 100.f * C.Num(); const int32 I0 = FMath::FloorToInt(X) % C.Num(), I1 = (I0 + 1) % C.Num();
			return FMath::Lerp(C[I0], C[I1], X - FMath::FloorToFloat(X));
		};
		for (int32 f = 0; f < 4; ++f)
		{
			const FFila& R = Filas[f];
			const float Y0 = f * ALTO_FILA + 18.f, Y1 = (f + 1) * ALTO_FILA - 4.f;
			const auto Punto2 = [&](float Pct, float V) { return FVector2f(FMath::Lerp(X0, X1, Pct / 100.f), FMath::Lerp(Y1, Y0, (FMath::Clamp(V, R.Min, R.Max) - R.Min) / (R.Max - R.Min))); };
			const auto Curva = [&](const TArray<float>* C, const FLinearColor& Col, float Grosor, int32 L)
			{
				if (!C || C->Num() < 2) { return; }
				TArray<FVector2f> Pts;
				for (int32 i = 0; i <= C->Num(); ++i) { Pts.Add(Punto2(100.f * i / C->Num(), (*C)[i % C->Num()])); }
				FSlateDrawElement::MakeLines(Fuera, L, G.ToPaintGeometry(), Pts, ESlateDrawEffect::None, Col, true, Grosor);
			};
			const auto Linea = [&](FVector2f A, FVector2f B, const FLinearColor& Col, float Grosor, int32 L)
			{
				FSlateDrawElement::MakeLines(Fuera, L, G.ToPaintGeometry(), TArray<FVector2f>({ A, B }), ESlateDrawEffect::None, Col, true, Grosor);
			};
			Texto(D->T(R.Rotulo), FVector2D(0.0, f * ALTO_FILA + 2.0), Fuente, C_GRIS, Capa);
			// marco: el cero y el despegue (60 %)
			Linea(Punto2(0.f, 0.f), Punto2(100.f, 0.f), C_GONIO_FONDO, 1.f, Capa);
			Linea(FVector2f(FMath::Lerp(X0, X1, 0.6f), Y0), FVector2f(FMath::Lerp(X0, X1, 0.6f), Y1), C_GONIO_ESCALA, 1.f, Capa);
			Curva(N ? N->Curvas.Find(R.A) : nullptr, C_GONIO_ESCALA, 1.5f, Capa + 1);
			Curva(P.Curvas.Find(R.A), C_AMBAR, 2.5f, Capa + 2);
			if (R.B) { Curva(P.Curvas.Find(R.B), C_SEGUNDA, 2.f, Capa + 2); }
			// instante actual: raya vertical y valor
			Linea(FVector2f(FMath::Lerp(X0, X1, Ciclo / 100.f), Y0 - 2.f), FVector2f(FMath::Lerp(X0, X1, Ciclo / 100.f), Y1 + 2.f), C_TINTA, 1.5f, Capa + 3);
			if (const TArray<float>* C = P.Curvas.Find(R.A))
			{
				Texto(FString::Printf(TEXT("%+.0f°"), Valor(*C, Ciclo)), FVector2D(X1 + 6.0, Y0 + 4.0), FuenteValor, C_AMBAR, Capa + 3);
			}
			if (R.B) { if (const TArray<float>* C = P.Curvas.Find(R.B)) { Texto(FString::Printf(TEXT("%+.0f°"), Valor(*C, Ciclo)), FVector2D(X1 + 6.0, Y0 + 20.0), FuenteValor, C_SEGUNDA, Capa + 3); } }
		}
		return Capa + 4;
	}
};

// ───────── Degradado al pie de una lista desplazable ─────────
// 24 px que funden el contenido en el panel cuando queda más lista por debajo (la visibilidad la decide quien lo usa).
class SCorpusDegradado : public SLeafWidget
{
public:
	SLATE_BEGIN_ARGS(SCorpusDegradado) {}
	SLATE_END_ARGS()
	void Construct(const FArguments&) {}
	virtual FVector2D ComputeDesiredSize(float) const override { return FVector2D(1.0, ALTO_DEGRADADO); }
	virtual int32 OnPaint(const FPaintArgs& Args, const FGeometry& G, const FSlateRect& Recorte, FSlateWindowElementList& Fuera, int32 Capa, const FWidgetStyle& Estilo, bool bActivo) const override
	{
		// Orient_Horizontal: las paradas son líneas horizontales y el color cambia de arriba abajo (posiciones en espacio local)
		TArray<FSlateGradientStop> Paradas;
		Paradas.Add(FSlateGradientStop(FVector2D(0.0, 0.0), C_DEGRADADO_INICIO));
		Paradas.Add(FSlateGradientStop(FVector2D(0.0, G.GetLocalSize().Y), C_DEGRADADO_FIN));
		FSlateDrawElement::MakeGradient(Fuera, Capa, G.ToPaintGeometry(), Paradas, Orient_Horizontal);
		return Capa;
	}
};

SCorpusInterfaz::~SCorpusInterfaz()
{
	if (ACorpusCuerpo* C = Cuerpo()) { C->AlCambiarSeleccion.Remove(HSel); C->AlCambiarCapas.Remove(HCapas); C->AlCambiarPostura.Remove(HPostura); C->AlCambiarHerramientas.Remove(HHerr); }
	if (UCorpusDatos* D = Datos()) { D->AlCambiarIdioma.Remove(HIdioma); }
}

ACorpusCuerpo* SCorpusInterfaz::Cuerpo() const
{
	return Jugador.IsValid() ? Jugador->Cuerpo() : nullptr;
}

UCorpusDatos* SCorpusInterfaz::Datos() const
{
	const UGameInstance* GI = Jugador.IsValid() ? Jugador->GetGameInstance() : nullptr;
	return GI ? GI->GetSubsystem<UCorpusDatos>() : nullptr;
}

TSharedRef<SWidget> SCorpusInterfaz::Boton(const FString& Texto, TFunction<void()> Accion, ECorpusBoton Papel) const
{
	return ConFoco(SNew(SButton)
		.ButtonStyle(&EstiloBoton(Papel))
		.ContentPadding(RELLENO_BOTON)
		.VAlign(VAlign_Center)
		.OnClicked_Lambda([Accion]() { Accion(); return FReply::Handled(); })
		[ SNew(STextBlock).Text(FText::FromString(Texto)).Font(Letra(T_CUERPO, Papel == ECorpusBoton::Normal ? EPeso::Regular : EPeso::Media))
			.ColorAndOpacity(FSlateColor(ColorTextoBoton(Papel))) ], &EstiloBoton(Papel));   // una sola línea: «Mostrar todo», «100 %» no se parten
}

void SCorpusInterfaz::PonerTamTexto(int32 Por)
{
	TamTexto = (Por == 90 || Por == 125 || Por == 150) ? Por : 100;
	if (GConfig)
	{
		GConfig->SetInt(INI_SECCION, INI_TAM_TEXTO, TamTexto, GGameUserSettingsIni);
		GConfig->Flush(false, GGameUserSettingsIni);
	}
}

void SCorpusInterfaz::PonerVision(int32 Tipo, bool bGuardar, bool bSimular)
{
	VisionColor = FMath::Clamp(Tipo, 0, 3);
	// FSlateRenderer::SetColorVisionDeficiencyType(tipo, gravedad 0–10, corregir, enseñar la corrección vista con la deficiencia).
	// Para el usuario: corrección completa (gravedad 10). bSimular (pruebas): sin corregir, cómo lo ve una persona con esa deficiencia.
	// Slate lo aplica a todo lo que compone en la ventana, así que puede alcanzar también a la imagen del modelo: mirarlo en captura.
	if (FSlateApplication::IsInitialized())
	{
		if (FSlateRenderer* R = FSlateApplication::Get().GetRenderer())
		{
			R->SetColorVisionDeficiencyType((EColorVisionDeficiency)VisionColor, VisionColor == 0 ? 0 : 10, !bSimular, false);
		}
	}
	if (bGuardar && GConfig)
	{
		GConfig->SetInt(INI_SECCION, INI_VISION, VisionColor, GGameUserSettingsIni);
		GConfig->Flush(false, GGameUserSettingsIni);
	}
}

void SCorpusInterfaz::NuevoContenido(FFundido& F, TSharedPtr<SVerticalBox>& Caja, bool bCruzar)
{
	if (!Caja.IsValid()) { return; }
	if (!bCruzar || !F.Capa.IsValid() || Caja->NumSlots() == 0) { Caja->ClearChildren(); return; }
	// un fundido a medias: la saliente anterior se quita y la caja actual pasa a ser la que se va
	if (F.Saliente.IsValid()) { F.Capa->RemoveSlot(F.Saliente.ToSharedRef()); }
	F.Saliente = Caja;
	F.Saliente->SetVisibility(EVisibility::HitTestInvisible);   // se ve, pero ya no se pulsa
	TSharedRef<SVerticalBox> Nueva = SNew(SVerticalBox);
	Nueva->SetRenderOpacity(0.f);
	F.Capa->AddSlot().VAlign(VAlign_Top)[ Nueva ];                // encima de la saliente (recibe los clics); las dos se cruzan
	Caja = Nueva;
	F.T = 0.f;
}

void SCorpusInterfaz::TickFundido(FFundido& F, const TSharedPtr<SVerticalBox>& Caja, float Dt)
{
	if (!F.Saliente.IsValid()) { return; }
	F.T = FMath::Min(1.f, F.T + FMath::Min(Dt, 0.1f) * EscalaAnim / DUR_FUNDIDO);
	const float E = FMath::InterpEaseOut(0.f, 1.f, F.T, 2.f);
	if (Caja.IsValid()) { Caja->SetRenderOpacity(E); }
	F.Saliente->SetRenderOpacity(1.f - E);
	if (F.T >= 1.f)
	{
		if (F.Capa.IsValid()) { F.Capa->RemoveSlot(F.Saliente.ToSharedRef()); }
		F.Saliente.Reset();
	}
}

bool SCorpusInterfaz::Escribiendo()
{
	if (!FSlateApplication::IsInitialized()) { return false; }
	const TSharedPtr<SWidget> F = FSlateApplication::Get().GetKeyboardFocusedWidget();
	if (!F.IsValid()) { return false; }
	const FName Tipo = F->GetType();
	return Tipo == FName(TEXT("SEditableText")) || Tipo == FName(TEXT("SMultiLineEditableText")) || Tipo == FName(TEXT("SEditableTextBox"));
}

void SCorpusInterfaz::EnfocarBuscador()
{
	if (Buscador.IsValid() && FSlateApplication::IsInitialized()) { FSlateApplication::Get().SetKeyboardFocus(Buscador, EFocusCause::SetDirectly); }
}

bool SCorpusInterfaz::CerrarConEsc()
{
	// 0) un menú desplegable abierto (idioma, tamaño del texto): Esc solo lo cierra
	for (const TSharedPtr<SComboButton>& M : { MenuIdioma, MenuAjustes })
	{
		if (M.IsValid() && M->IsOpen()) { M->SetIsOpen(false); return true; }
	}
	// 1) resultados del buscador
	if (Buscador.IsValid() && !Buscador->GetText().IsEmpty())
	{
		Buscador->SetText(FText::GetEmpty());
		RehacerResultados(FText::GetEmpty());
		if (FSlateApplication::IsInitialized()) { FSlateApplication::Get().ClearKeyboardFocus(EFocusCause::Cleared); }
		return true;
	}
	// 2) ficha de la estructura seleccionada
	ACorpusCuerpo* C = Cuerpo();
	if (C && !bVerEst && !C->Seleccionada().IsEmpty()) { C->Seleccionar(FString()); return true; }
	// 3) Estudiar
	if (bVerEst) { AbrirEstudio(false); return true; }
	return false;
}

// ───────── Animación de los paneles ─────────

EVisibility SCorpusInterfaz::VisAnim(int32 i) const
{
	const FPanelAnim& A = Anim[i];
	const bool bVer = A.Ver && A.Ver();
	if (bVer) { return EVisibility::Visible; }
	return A.V > 0.01f ? EVisibility::HitTestInvisible : EVisibility::Collapsed;   // se está yendo: se ve, pero no se pulsa
}

void SCorpusInterfaz::Tick(const FGeometry& G, const double Tiempo, const float Dt)
{
	SCompoundWidget::Tick(G, Tiempo, Dt);
	// escala: la curva del plan por el lado corto de la ventana en píxeles × «Tamaño del texto». El motor ya aplica su propia
	// escala por resolución (curva de DefaultEngine.ini, que no se toca): se descuenta para que mande la nuestra.
	{
		const float EscMotor = FMath::Max((float)G.GetAccumulatedLayoutTransform().GetScale(), 0.01f);
		const FVector2D Local = G.GetLocalSize();
		const FVector2D Px = Local * (double)EscMotor;
		if (Px.X > 1.0 && Px.Y > 1.0)
		{
			float Meta = EscalaPorLado((float)FMath::Min(Px.X, Px.Y)) * TamTexto / 100.f;
			// con letra grande en ventanas estrechas, tope para que capas, buscador y ficha quepan sin pisarse
			Meta = FMath::Min(Meta, (float)Px.X / ANCHO_MIN_PANELES);
			const float Nueva = Meta / EscMotor;
			if (FMath::Abs(Nueva - EscalaUI) > 0.001f) { EscalaUI = Nueva; }
		}
	}
	TamVista = FVector2D(G.GetLocalSize()) / (double)FMath::Max(EscalaUI, 0.01f);   // en las unidades de dentro del SDPIScaler
	ActualizarZonaLibre();
	// la barra de disección pinta la pieza aislada; la tecla I la cambia sin pasar por la interfaz
	if (const ACorpusCuerpo* Cu = Cuerpo()) { if (Cu->Aislada() != AisladaPintada) { RehacerHerramientas(); } }
	// subrayado de la barra de modos: 180 ms con salida suave hasta la pestaña del modo activo
	{
		const int32 Meta = ModoActivo();
		if (Meta != ModoMeta) { ModoDesde = ModoPos; ModoMeta = Meta; ModoT = 0.f; }
		ModoT = FMath::Min(1.f, ModoT + FMath::Min(Dt, 0.1f) * EscalaAnim / DUR_MODO);
		ModoPos = FMath::Lerp(ModoDesde, (float)ModoMeta, FMath::InterpEaseOut(0.f, 1.f, ModoT, 2.f));
		if (FilaModos.IsValid()) { const float A = (float)FilaModos->GetTickSpaceGeometry().GetLocalSize().X / 3.f; if (A > 1.f) { AnchoPestana = A; } }
		if (Subrayado.IsValid()) { Subrayado->SetRenderTransform(FSlateRenderTransform(FVector2D(ModoPos * AnchoPestana + E_3, 0.0))); }
	}
	// zona libre para los rótulos de los relieves: medida sobre los paneles de verdad (no con cifras fijas)
	if (Marcas.IsValid())
	{
		const bool bIzq = Anim[P_IZQ].W.IsValid() && Anim[P_IZQ].V > 0.5f;
		const TSharedPtr<SWidget>& Izq = bIzq ? Anim[P_IZQ].W : Anim[P_MINI].W;
		Marcas->LimIzq = M_PANTALLA + (Izq.IsValid() ? Izq->GetDesiredSize().X : 0.0) + E_2;
		const bool bFicha = Anim[P_FICHA].W.IsValid() && Anim[P_FICHA].V > 0.01f;
		Marcas->LimDer = M_PANTALLA + (bFicha ? Anim[P_FICHA].W->GetDesiredSize().X : 0.0) + E_2;
		// solo el campo del buscador (más su marco): la lista de resultados se cierra con Esc
		Marcas->LimArriba = M_PANTALLA + 2.0 * E_3 + (Buscador.IsValid() ? Buscador->GetDesiredSize().Y : 40.0) + E_2;
	}
	// fundido cruzado del contenido de la ficha y del estudio (120 ms)
	TickFundido(FundFicha, CajaFicha, Dt);
	TickFundido(FundEst, CajaEst, Dt);
	// acercamiento exponencial: ~200 ms hasta el 95 %; suave al principio y al final por el deslizamiento con curva
	const float K = 1.f - FMath::Exp(-15.f * EscalaAnim * FMath::Min(Dt, 0.1f));
	for (FPanelAnim& A : Anim)
	{
		if (!A.W.IsValid()) { continue; }
		const float Meta = (A.Ver && A.Ver()) ? 1.f : 0.f;
		A.V = FMath::Abs(Meta - A.V) < 0.002f ? Meta : FMath::Lerp(A.V, Meta, K);
		const float E = FMath::InterpEaseOut(0.f, 1.f, A.V, 2.f);
		A.W->SetRenderOpacity(A.V);
		A.W->SetRenderTransform(FSlateRenderTransform(A.Desde * (1.f - E)));
	}
}

void SCorpusInterfaz::Construct(const FArguments& Args)
{
	Jugador = Args._Jugador;
	SetVisibility(EVisibility::SelfHitTestInvisible);

	// «Tamaño del texto» guardado en la configuración del usuario (GameUserSettings.ini)
	{
		int32 Guardado = 100;
		if (GConfig && GConfig->GetInt(INI_SECCION, INI_TAM_TEXTO, Guardado, GGameUserSettingsIni)) { TamTexto = (Guardado == 90 || Guardado == 125 || Guardado == 150) ? Guardado : 100; }
		// «Visión de color» guardada: se aplica ya (sin volver a escribirla)
		int32 Vision = 0;
		if (GConfig && GConfig->GetInt(INI_SECCION, INI_VISION, Vision, GGameUserSettingsIni) && Vision != 0) { PonerVision(Vision, false); }
	}

	// paneles animados: condición para estar a la vista y desde dónde entran (desplazamientos ≤ 12 px, PLAN_INTERFAZ.md)
	Anim[P_IZQ].Ver = [this]() { return !bPanelPlegado; };                     Anim[P_IZQ].Desde = FVector2D(-12, 0);
	Anim[P_MINI].Ver = [this]() { return bPanelPlegado; };                     Anim[P_MINI].Desde = FVector2D(-8, 0);
	Anim[P_BUSCA].Ver = []() { return true; };                                 Anim[P_BUSCA].Desde = FVector2D(0, -8);
	Anim[P_MOV].Ver = [this]() { const ACorpusCuerpo* C = Cuerpo(); return !bVerEst && C && C->MovimientoDisponible() && (bVerMov || C->HayPostura()); };
	Anim[P_MOV].Desde = FVector2D(0, 12);
	Anim[P_FICHA].Ver = [this]() { const ACorpusCuerpo* C = Cuerpo(); return !bVerEst && C && !C->Seleccionada().IsEmpty(); };
	Anim[P_FICHA].Desde = FVector2D(12, 0);
	Anim[P_EST].Ver = [this]() { return bVerEst; };                            Anim[P_EST].Desde = FVector2D(12, 0);
	Anim[P_BARRA].Ver = [this]() { return !bVerEst; };                         Anim[P_BARRA].Desde = FVector2D(0, 8);   // en Estudiar manda el recorrido
	Anim[P_VISTAS].Ver = []() { return true; };                                Anim[P_VISTAS].Desde = FVector2D(-8, 0);

	ChildSlot
	[
		// toda la interfaz escala con la ventana y con «Tamaño del texto» (EscalaUI se calcula en Tick)
		SNew(SDPIScaler).DPIScale_Lambda([this]() { return EscalaUI; })
		[
		SNew(SOverlay)
		// ── Debajo de los paneles: marcas de los relieves óseos sobre el modelo ──
		+ SOverlay::Slot().HAlign(HAlign_Fill).VAlign(VAlign_Fill)[ SAssignNew(Marcas, SCorpusMarcas) ]
		// ── Columna izquierda: barra de modos y, debajo, el panel de capas (o su botón cuando está plegado) ──
		+ SOverlay::Slot().HAlign(HAlign_Left).VAlign(VAlign_Fill).Padding(M_PANTALLA)
		[
			SNew(SVerticalBox)
			+ SVerticalBox::Slot().AutoHeight()[ SNew(SBox).WidthOverride(ANCHO_IZQ)[ SAssignNew(CajaModos, SVerticalBox) ] ]
			+ SVerticalBox::Slot().FillHeight(1.f).Padding(0, E_2, 0, 0)
			[
				SNew(SOverlay)
				// panel izquierdo: cabecera (marca, idioma, ajustes, plegar), cuerpo y capas
				+ SOverlay::Slot().HAlign(HAlign_Left).VAlign(VAlign_Fill)
				[
					SAssignNew(Anim[P_IZQ].W, SBox).WidthOverride(ANCHO_IZQ)
					.Visibility_Lambda([this]() { return VisAnim(P_IZQ); })
					[
						SNew(SBorder).BorderImage(Panel()).Padding(RELLENO_PANEL)
						[
							SNew(SVerticalBox)
							+ SVerticalBox::Slot().AutoHeight()[ SAssignNew(CajaBarra, SVerticalBox) ]
							+ SVerticalBox::Slot().FillHeight(1.f).Padding(0, E_3, 0, 0)
							[
								SNew(SOverlay)
								+ SOverlay::Slot()
								[
									SAssignNew(RolloCapas, SScrollBox).ScrollBarStyle(&EstiloRollo()).ScrollBarThickness(GROSOR_ROLLO)
									+ SScrollBox::Slot()[ SAssignNew(CajaCapas, SVerticalBox) ]
								]
								// degradado de 24 px al pie mientras quede lista por debajo
								+ SOverlay::Slot().HAlign(HAlign_Fill).VAlign(VAlign_Bottom)
								[
									SNew(SCorpusDegradado)
									.Visibility_Lambda([this]()
									{
										const bool bMas = RolloCapas.IsValid() && RolloCapas->GetScrollOffsetOfEnd() - RolloCapas->GetScrollOffset() > 1.f;
										return bMas ? EVisibility::HitTestInvisible : EVisibility::Collapsed;
									})
								]
							]
						]
					]
				]
				// panel plegado: solo un botón para volver a abrirlo
				+ SOverlay::Slot().HAlign(HAlign_Left).VAlign(VAlign_Top)
				[
					SAssignNew(Anim[P_MINI].W, SBox)
					.Visibility_Lambda([this]() { return VisAnim(P_MINI); })
					[
						SNew(SBorder).BorderImage(Panel()).Padding(E_2)[ SAssignNew(CajaMini, SVerticalBox) ]
					]
				]
			]
		]
		// ── Abajo a la izquierda, sobre el visor: cruceta de vistas (sigue al borde del panel izquierdo mientras se pliega) ──
		+ SOverlay::Slot().HAlign(HAlign_Fill).VAlign(VAlign_Bottom)
		[
			SNew(SBox).HAlign(HAlign_Left).Padding_Lambda([this]() { return FMargin(BordeIzq(), 0.f, 0.f, M_PANTALLA); })
			[
				SAssignNew(Anim[P_VISTAS].W, SBox)
				.Visibility_Lambda([this]() { return VisAnim(P_VISTAS); })
				[
					SNew(SBorder).BorderImage(Panel()).Padding(E_1)[ SAssignNew(CajaVistas, SVerticalBox) ]
				]
			]
		]
		// ── Abajo, centrada en la zona libre: barra flotante de disección ──
		// (posición calculada a mano: SBox con relleno y HAlign_Center descentraba la barra hacia la derecha)
		+ SOverlay::Slot().HAlign(HAlign_Left).VAlign(VAlign_Bottom)
		[
			SNew(SBox)
			.Padding_Lambda([this]()
			{
				// a la izquierda, después de la cruceta; a la derecha, antes de lo que llega al pie (estudio, ficha larga, movimiento)
				const float Izq = BordeIzq() + (Anim[P_VISTAS].W.IsValid() ? (float)Anim[P_VISTAS].W->GetDesiredSize().X + E_3 : 0.f);
				// siempre abajo (subirla por encima del panel de movimiento la dejaba flotando sobre el pecho del modelo)
				const float Der = BordeDer(true);
				const float Ancho = Anim[P_BARRA].W.IsValid() ? (float)Anim[P_BARRA].W->GetDesiredSize().X : 0.f;
				const float Hueco = FMath::Max((float)TamVista.X - Izq - Der, 0.f);
				// la escala (si no cabe) se aplica alrededor del centro: el centro visual queda en el centro del hueco
				return FMargin(FMath::Max(Izq + 0.5f * (Hueco - Ancho), 0.f), 0.f, 0.f, M_PANTALLA);
			})
			[
				// si no cabe (junto al panel de movimiento, ventana estrecha o texto grande) se encoge entera en lugar de pisar los paneles.
				// Escala propia por fotograma: SScaleBox se quedaba con una escala inválida tras ocultarse la barra (Estudiar) y no volvía.
				SNew(SBox).RenderTransformPivot(FVector2D(0.5f, 1.f))
				.RenderTransform_Lambda([this]()
				{
					const float Izq = BordeIzq() + (Anim[P_VISTAS].W.IsValid() ? (float)Anim[P_VISTAS].W->GetDesiredSize().X + E_3 : 0.f);
					const float Hueco = FMath::Max((float)TamVista.X - Izq - BordeDer(true), 160.f);
					const float Ancho = Anim[P_BARRA].W.IsValid() ? (float)Anim[P_BARRA].W->GetDesiredSize().X : 0.f;
					const float S = Ancho > 1.f ? FMath::Clamp(Hueco / Ancho, 0.5f, 1.f) : 1.f;
					return TOptional<FSlateRenderTransform>(FSlateRenderTransform(S));
				})
				[
					SAssignNew(Anim[P_BARRA].W, SBox).HeightOverride(ALTO_BARRA)
					.Visibility_Lambda([this]() { return VisAnim(P_BARRA); })
					[
						SNew(SBorder).BorderImage(Pildora()).Padding(FMargin(E_2, 0.f)).VAlign(VAlign_Center)[ SAssignNew(CajaHerr, SVerticalBox) ]
					]
				]
			]
		]
		// ── Arriba: buscador, centrado entre la barra de modos y los paneles de la derecha (se encoge si no cabe) ──
		+ SOverlay::Slot().HAlign(HAlign_Left).VAlign(VAlign_Top)
		[
			SNew(SBox)
			.Padding_Lambda([this]()
			{
				// centrado a mano entre la barra de modos y los paneles de la derecha; si no cabe, se estrecha (WidthOverride_Lambda)
				const float Izq = M_PANTALLA + ANCHO_IZQ + E_2, Der = BordeDer(false);
				const float Hueco = FMath::Max((float)TamVista.X - Izq - Der, 0.f);
				return FMargin(Izq + FMath::Max(0.5f * (Hueco - FMath::Min(ANCHO_BUSCADOR, Hueco)), 0.f), M_PANTALLA, 0.f, M_PANTALLA);
			})
			[
			SAssignNew(Anim[P_BUSCA].W, SBox)
			.WidthOverride_Lambda([this]()
			{
				const float Hueco = (float)TamVista.X - (M_PANTALLA + ANCHO_IZQ + E_2) - BordeDer(false);
				return FOptionalSize(FMath::Clamp(Hueco, 200.f, ANCHO_BUSCADOR));
			})
			[
				SNew(SBorder).BorderImage(Panel()).Padding(E_3)
				[
					SNew(SVerticalBox)
					+ SVerticalBox::Slot().AutoHeight()
					[
						SAssignNew(Buscador, SEditableTextBox).Style(&EstiloCampo())
						.OnTextChanged(this, &SCorpusInterfaz::RehacerResultados)
						// Esc dentro del buscador: borra la búsqueda y suelta el foco (no llega al modelo)
						.OnKeyDownHandler_Lambda([this](const FGeometry&, const FKeyEvent& K)
						{
							if (K.GetKey() == EKeys::Escape && Buscador.IsValid())
							{
								const bool bHabia = !Buscador->GetText().IsEmpty();
								if (bHabia) { Buscador->SetText(FText::GetEmpty()); RehacerResultados(FText::GetEmpty()); }
								FSlateApplication::Get().ClearKeyboardFocus(EFocusCause::Cleared);
								return bHabia ? FReply::Handled() : FReply::Unhandled();   // vacío: Esc sigue (cierra la ficha o Estudiar)
							}
							return FReply::Unhandled();
						})
					]
					+ SVerticalBox::Slot().AutoHeight().MaxHeight(420.f)
					[
						SNew(SScrollBox).ScrollBarStyle(&EstiloRollo()).ScrollBarThickness(GROSOR_ROLLO)
						+ SScrollBox::Slot()[ SAssignNew(CajaResultados, SVerticalBox) ]
					]
				]
			]
			]
		]
		// ── Abajo: movimiento (rango articular) ──
		// (a la derecha: en el centro tapaba las piernas y los pies, que es lo que hay que ver en la marcha)
		+ SOverlay::Slot().HAlign(HAlign_Right).VAlign(VAlign_Bottom).Padding(M_PANTALLA)
		[
			SAssignNew(Anim[P_MOV].W, SBox).WidthOverride(ANCHO_MOV)
			.Visibility_Lambda([this]() { return VisAnim(P_MOV); })
			[
				// el modo activo tiñe el borde de su panel
				SNew(SBorder).BorderImage_Lambda([this]() { return ModoActivo() == 1 ? PanelModo() : Panel(); }).Padding(E_4)[ SAssignNew(CajaMov, SVerticalBox) ]
			]
		]
		// ── Derecha: ficha de la estructura seleccionada ──
		+ SOverlay::Slot().HAlign(HAlign_Right).VAlign(VAlign_Top).Padding(M_PANTALLA)
		[
			SAssignNew(Anim[P_FICHA].W, SBox).WidthOverride(ANCHO_FICHA)
			// la ficha no baja hasta el panel de movimiento (antes se pisaban): se acorta y su contenido se desplaza.
			// TamVista y los tamaños deseados están en las mismas unidades (dentro del SDPIScaler).
			.MaxDesiredHeight_Lambda([this]()
			{
				const float Alto = FMath::Max((float)TamVista.Y, 400.f);
				const float Mov = (Anim[P_MOV].W.IsValid() && Anim[P_MOV].V > 0.01f) ? (float)Anim[P_MOV].W->GetDesiredSize().Y + M_PANTALLA : 0.f;
				return FOptionalSize(FMath::Clamp(Alto - 2.f * M_PANTALLA - Mov - E_3, 120.f, 860.f));
			})
			.Visibility_Lambda([this]()
			{
				// con el texto grande el panel de movimiento puede ocupar casi toda la altura: si la ficha no cabe
				// encima (menos de 120), se oculta en lugar de montarse sobre él
				if (Anim[P_MOV].W.IsValid() && Anim[P_MOV].V > 0.01f)
				{
					const float Libre = FMath::Max((float)TamVista.Y, 400.f) - 2.f * M_PANTALLA - (float)Anim[P_MOV].W->GetDesiredSize().Y - M_PANTALLA - E_3;
					if (Libre < 120.f) { return EVisibility::Collapsed; }
				}
				return VisAnim(P_FICHA);
			})
			[
				SNew(SBorder).BorderImage_Lambda([this]() { return ModoActivo() == 0 ? PanelModo() : Panel(); }).Padding(RELLENO_PANEL)
				[
					SAssignNew(RolloFicha, SScrollBox).ScrollBarStyle(&EstiloRollo()).ScrollBarThickness(GROSOR_ROLLO)
					+ SScrollBox::Slot()[ SAssignNew(FundFicha.Capa, SOverlay) + SOverlay::Slot().VAlign(VAlign_Top)[ SAssignNew(CajaFicha, SVerticalBox) ] ]
				]
			]
		]
		// ── Derecha, a toda la altura: panel de estudio (lecciones, recorridos, kinesiología, casos, patologías, glosario) ──
		+ SOverlay::Slot().HAlign(HAlign_Right).VAlign(VAlign_Fill).Padding(M_PANTALLA)
		[
			SAssignNew(Anim[P_EST].W, SBox).WidthOverride(ANCHO_EST)
			.Visibility_Lambda([this]() { return VisAnim(P_EST); })
			[
				SNew(SBorder).BorderImage(PanelModo()).Padding(RELLENO_PANEL)   // solo se ve en el modo Estudiar
				[
					SNew(SVerticalBox)
					+ SVerticalBox::Slot().AutoHeight()[ SAssignNew(CajaEstCab, SVerticalBox) ]
					+ SVerticalBox::Slot().FillHeight(1.f).Padding(0, E_2, 0, 0)
					[
						SAssignNew(RolloEst, SScrollBox).ScrollBarStyle(&EstiloRollo()).ScrollBarThickness(GROSOR_ROLLO)
						+ SScrollBox::Slot()[ SAssignNew(FundEst.Capa, SOverlay) + SOverlay::Slot().VAlign(VAlign_Top)[ SAssignNew(CajaEst, SVerticalBox) ] ]
					]
				]
			]
		]
		]
	];

	if (ACorpusCuerpo* C = Cuerpo())
	{
		HSel = C->AlCambiarSeleccion.AddSP(this, &SCorpusInterfaz::RehacerFicha);
		HCapas = C->AlCambiarCapas.AddSP(this, &SCorpusInterfaz::RehacerCapas);
		HPostura = C->AlCambiarPostura.AddSP(this, &SCorpusInterfaz::AlCambiarPostura);
		HHerr = C->AlCambiarHerramientas.AddSP(this, &SCorpusInterfaz::RehacerHerramientas);
	}
	if (UCorpusDatos* D = Datos())
	{
		// al cambiar de idioma el examen vuelve a empezar: las respuestas se guardan por índice y la versión traducida
		// puede tener otro orden o número de preguntas
		HIdioma = D->AlCambiarIdioma.AddSPLambda(this, [this]() { EstResp.Empty(); EstPregunta = 0; Reconstruir(); });
	}
	if (Marcas.IsValid()) { Marcas->Jugador = Jugador; }
	Reconstruir();
}

void SCorpusInterfaz::Reconstruir()
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!D || !C || !CajaBarra.IsValid()) { return; }
	TWeakObjectPtr<ACorpusCuerpo> WC(C);
	TWeakObjectPtr<UCorpusDatos> WD(D);

	if (Buscador.IsValid()) { Buscador->SetHintText(FText::FromString(D->T(TEXT("Buscar estructura…")))); }

	if (CajaMini.IsValid())
	{
		CajaMini->ClearChildren();
		CajaMini->AddSlot().AutoHeight()
		[
			SNew(SBox).ToolTipText(FText::FromString(D->T(TEXT("Abrir el panel de capas"))))[ Boton(TEXT("»  ") + D->T(TEXT("Capas")), [this]() { PlegarPanel(false); }) ]
		];
	}

	CuerpoPintado = (uint8)C->Cuerpo();
	CajaBarra->ClearChildren();

	// ── Cabecera: marca, idioma y ajustes (menús desplegables) y plegar ──
	{
		// idioma: código del activo en el botón; en el menú, cada idioma con su nombre propio (no se traduce)
		TSharedRef<SVerticalBox> ListaIdiomas = SNew(SVerticalBox);
		ListaIdiomas->AddSlot().AutoHeight().Padding(E_1, 0, E_1, E_1)[ Etiqueta(D->T(TEXT("Idioma"))) ];
		const TPair<const TCHAR*, const TCHAR*> Idiomas[] = { {TEXT("es"), TEXT("Español")}, {TEXT("en"), TEXT("English")}, {TEXT("pt"), TEXT("Português (Brasil)")}, {TEXT("fr"), TEXT("Français")}, {TEXT("de"), TEXT("Deutsch")} };
		for (const auto& Par : Idiomas)
		{
			const FString Cod(Par.Key);
			const bool bSel = D->Idioma() == Cod;
			ListaIdiomas->AddSlot().AutoHeight().Padding(0, 1)
			[
				SNew(SBox).MinDesiredWidth(200.f)
				[
					BotonFila(SNew(SHorizontalBox)
						+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, E_3, 0)
						[ SNew(SBox).WidthOverride(24.f)[ TxtLinea(Cod.ToUpper(), T_CUERPO, bSel ? C_ACENTO_ENCIMA : C_GRIS, EPeso::Negrita) ] ]
						+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)[ TxtLinea(Par.Value, T_CUERPO, bSel ? C_ACENTO_ENCIMA : C_TINTA, bSel ? EPeso::Media : EPeso::Regular) ],
						[this, WD, Cod]()
						{
							if (MenuIdioma.IsValid()) { MenuIdioma->SetIsOpen(false); }
							if (WD.IsValid()) { WD->PonerIdioma(Cod); }   // rehace la interfaz entera (Reconstruir)
						},
						bSel ? &EstiloBoton(ECorpusBoton::Seleccionado) : nullptr)
				]
			];
		}
		// ajustes: «Tamaño del texto» (90 · 100 · 125 · 150 %, multiplica la escala por resolución; se guarda para la próxima vez)
		TSharedRef<SVerticalBox> ListaAjustes = SNew(SVerticalBox);
		ListaAjustes->AddSlot().AutoHeight().Padding(E_1, 0, E_1, E_2)[ Etiqueta(D->T(TEXT("Tamaño del texto"))) ];
		TSharedRef<SHorizontalBox> FilaTam = SNew(SHorizontalBox);
		for (const int32 Por : { 90, 100, 125, 150 })
		{
			FilaTam->AddSlot().AutoWidth().Padding(Por == 90 ? 0.f : HUECO, 0, 0, 0)
			[ BotonSel(FString::Printf(TEXT("%d %%"), Por), [this, Por]() { if (MenuAjustes.IsValid()) { MenuAjustes->SetIsOpen(false); } PonerTamTexto(Por); Reconstruir(); }, TamTexto == Por) ];
		}
		ListaAjustes->AddSlot().AutoHeight()[ FilaTam ];
		// «Visión de color»: filtro del motor (Slate) para deuteranopía, protanopía y tritanopía; se guarda como el tamaño del texto
		{
			const FString Ayuda = D->T(TEXT("Filtro de color del motor para deuteranopía, protanopía o tritanopía. Ajusta la imagen de la ventana; no cambia los colores de las capas en los datos."));
			ListaAjustes->AddSlot().AutoHeight().Padding(E_1, E_3, E_1, E_2)[ SNew(SBox).ToolTipText(FText::FromString(Ayuda))[ Etiqueta(D->T(TEXT("Visión de color"))) ] ];
			for (int32 v = 0; v < 4; ++v)
			{
				const bool bSel = VisionColor == v;
				ListaAjustes->AddSlot().AutoHeight().Padding(0, 1)
				[
					SNew(SBox).MinDesiredWidth(200.f).ToolTipText(FText::FromString(Ayuda))
					[
						// texto sin ToolTip propio: así se ve la ayuda de la opción
						BotonFila(SNew(STextBlock).Text(FText::FromString(D->T(NOMBRES_VISION[v]))).Font(Letra(T_CUERPO, bSel ? EPeso::Media : EPeso::Regular))
								.ColorAndOpacity(FSlateColor(bSel ? C_ACENTO_ENCIMA : C_TINTA)),
							[this, v]() { if (MenuAjustes.IsValid()) { MenuAjustes->SetIsOpen(false); } PonerVision(v); Reconstruir(); },
							bSel ? &EstiloBoton(ECorpusBoton::Seleccionado) : nullptr)
					]
				];
			}
		}

		const auto Menu = [](TSharedPtr<SComboButton>& Guardar, const TSharedRef<SWidget>& Etiq, const FString& Ayuda, const TSharedRef<SWidget>& Contenido) -> TSharedRef<SWidget>
		{
			return SNew(SBox).MinDesiredHeight(BOTON_ALTO_MIN)
			[
				SAssignNew(Guardar, SComboButton).ComboButtonStyle(&EstiloMenu()).ButtonStyle(&EstiloBoton(ECorpusBoton::Normal))
				.HasDownArrow(false).ContentPadding(FMargin(E_2, E_1)).VAlign(VAlign_Center)
				// el menú se dibuja dentro de esta ventana (sale en las capturas y respeta la escala de la interfaz)
				.Method(EPopupMethod::UseCurrentWindow).MenuPlacement(MenuPlacement_BelowAnchor)
				.ToolTipText(FText::FromString(Ayuda))
				.ButtonContent()[ Etiq ]
				.MenuContent()[ Contenido ]
			];
		};
		CajaBarra->AddSlot().AutoHeight()
		[
			SNew(SHorizontalBox)
			+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)[ Txt(TEXT("CORPUS"), T_MARCA_CORPUS, C_TINTA, EPeso::Negrita) ]
			+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, HUECO, 0)
			[
				Menu(MenuIdioma,
					SNew(SHorizontalBox)
					// texto sin ToolTip propio: así se ve el del botón («Idioma»)
					+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)[ SNew(STextBlock).Text(FText::FromString(D->Idioma().ToUpper())).Font(Letra(T_CUERPO, EPeso::Media)).ColorAndOpacity(FSlateColor(C_TINTA)) ]
					+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(E_1, 0, 0, 0)[ Chevron(true, C_GRIS) ],
					D->T(TEXT("Idioma")), ListaIdiomas)
			]
			+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, HUECO, 0)
			[
				Menu(MenuAjustes, SNew(STextBlock).Text(FText::FromString(TEXT("Aa"))).Font(Letra(T_CUERPO, EPeso::Media)).ColorAndOpacity(FSlateColor(C_TINTA)),
					D->T(TEXT("Ajustes")) + TEXT(": ") + D->T(TEXT("Tamaño del texto")) + TEXT(" · ") + D->T(TEXT("Visión de color")), ListaAjustes)
			]
			// plegar el panel: el modelo ocupa toda la pantalla
			+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)
			[ SNew(SBox).ToolTipText(FText::FromString(D->T(TEXT("Plegar el panel"))))[ Boton(TEXT("«"), [this]() { PlegarPanel(true); }) ] ]
		];
	}
	CajaBarra->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ Txt(D->T(TEXT("Atlas anatómico 3D libre")), T_SECUNDARIO, C_GRIS) ];

	// ── Cuerpo: hombre, mujer o Visible Human, como control segmentado (tres partes iguales dentro de una tarjeta) ──
	{
		TSharedRef<SUniformGridPanel> Seg = SNew(SUniformGridPanel).SlotPadding(FMargin(2.f, 0.f));
		const TPair<const TCHAR*, ECorpusCuerpo> Cuerpos[] = { {TEXT("Hombre"), ECorpusCuerpo::Hombre}, {TEXT("Mujer"), ECorpusCuerpo::Mujer}, {TEXT("Visible Human"), ECorpusCuerpo::VisibleHuman} };
		for (int32 k = 0; k < 3; ++k)
		{
			const ECorpusCuerpo Cual = Cuerpos[k].Value;
			const bool bSel = C->Cuerpo() == Cual;
			const ECorpusBoton Papel = bSel ? ECorpusBoton::Seleccionado : ECorpusBoton::Normal;
			Seg->AddSlot(k, 0)
			[
				ConFoco(SNew(SButton).ButtonStyle(&EstiloBoton(Papel)).ContentPadding(FMargin(E_1, E_2)).HAlign(HAlign_Center).VAlign(VAlign_Center)
					.OnClicked_Lambda([WC, Cual]() { if (WC.IsValid()) { WC->PonerCuerpo(Cual); } return FReply::Handled(); })
					[ TxtLinea(D->T(Cuerpos[k].Key), T_CUERPO, ColorTextoBoton(Papel), bSel ? EPeso::Media : EPeso::Regular) ], &EstiloBoton(Papel))
			];
		}
		CajaBarra->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ SNew(SBorder).BorderImage(Panel2()).Padding(2.f)[ Seg ] ];
	}

	RehacerModos();
	RehacerVistas();
	RehacerEstudio();
	RehacerHerramientas();
	RehacerCapas();
	RehacerFicha();
	MovPintado = FIntVector(-2, -2, -2);
	RehacerMovimiento();
}

void SCorpusInterfaz::RehacerHerramientas()
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!D || !C || !CajaHerr.IsValid()) { return; }
	CajaHerr->ClearChildren();
	AisladaPintada = C->Aislada();
	TWeakObjectPtr<ACorpusCuerpo> WC(C);
	TWeakObjectPtr<UCorpusDatos> WD(D);
	TSharedRef<SHorizontalBox> Fila = SNew(SHorizontalBox);
	const auto Pon = [&Fila](const TSharedRef<SWidget>& W, float Antes) { Fila->AddSlot().AutoWidth().VAlign(VAlign_Center).Padding(Antes, 0.f, 0.f, 0.f)[ W ]; };
	const auto Raya = [&Pon]() { Pon(Separador(), E_2); };
	const FString SinSel = D->T(TEXT("Selecciona una estructura en el modelo"));

	// ── Aislar y ocultar la estructura seleccionada (sin selección quedan desactivados; aislar otra vez lo deshace) ──
	Pon(BotonBarra(D->T(TEXT("Aislar")), D->T(TEXT("Aislar la estructura seleccionada (I)")),
		[WC]()
		{
			if (!WC.IsValid()) { return; }
			const FString A = WC->Aislada(), S = WC->Seleccionada();
			WC->Aislar((!A.IsEmpty() && (S.IsEmpty() || S == A)) ? A : S);   // Tick rehace la barra al ver el cambio
		},
		C->Aislada().IsEmpty() ? ECorpusBoton::Normal : ECorpusBoton::Seleccionado,
		TAttribute<bool>::CreateLambda([WC]() { return WC.IsValid() && (!WC->Seleccionada().IsEmpty() || !WC->Aislada().IsEmpty()); }), SinSel), 0.f);
	Pon(BotonBarra(D->T(TEXT("Ocultar")), D->T(TEXT("Ocultar la estructura seleccionada (H)")),
		[WC]() { if (WC.IsValid() && !WC->Seleccionada().IsEmpty()) { WC->Ocultar(WC->Seleccionada()); } },
		ECorpusBoton::Normal, TAttribute<bool>::CreateLambda([WC]() { return WC.IsValid() && !WC->Seleccionada().IsEmpty(); }), SinSel), HUECO);
	Raya();

	// ── Fantasma: todo translúcido menos la capa de la pieza seleccionada (sin selección, menos los huesos) ──
	Pon(BotonBarra(D->T(TEXT("Fantasma")), D->T(TEXT("Fantasma: todo translúcido menos la capa de la estructura seleccionada")),
		[WC]() { if (WC.IsValid()) { WC->Fantasma(!WC->EnFantasma()); } }, C->EnFantasma() ? ECorpusBoton::Seleccionado : ECorpusBoton::Normal), E_2);
	Raya();

	// ── Pelar capas de músculo: − devuelve una, + quita la más superficial; en medio, la más superficial que se ve ──
	Pon(BotonBarra(TEXT("−"), D->T(TEXT("Devuelve la última capa de músculos quitada")),
		[WC]() { if (WC.IsValid()) { PonerPelado(WC.Get(), NivelPelado(WC.Get()) - 1); } }, ECorpusBoton::Normal,
		TAttribute<bool>::CreateLambda([WC]() { return NivelPelado(WC.Get()) > 0; })), E_2);
	Pon(SNew(SBox).MinDesiredWidth(ANCHO_PELADO).HAlign(HAlign_Center)
		.ToolTipText(FText::FromString(D->T(TEXT("Capa de músculos más superficial a la vista"))))
		[
			SNew(STextBlock).Font(Letra(T_SECUNDARIO, EPeso::Media)).ColorAndOpacity(FSlateColor(C_TINTA))
			.Text_Lambda([WC, WD]() { return WD.IsValid() ? FText::FromString(WD->T(NOMBRES_PELADO[NivelPelado(WC.Get())])) : FText(); })
		], E_1);
	Pon(BotonBarra(TEXT("+"), D->T(TEXT("Pelar: quita la capa de músculos más superficial")),
		[WC]() { if (WC.IsValid()) { PonerPelado(WC.Get(), NivelPelado(WC.Get()) + 1); } }, ECorpusBoton::Normal,
		TAttribute<bool>::CreateLambda([WC]() { return WC.IsValid() && NivelPelado(WC.Get()) < 2; })), E_1);
	Raya();

	// ── Plano de corte: S, C o A (la inicial del plano en el idioma; otra vez sobre el activo lo apaga), posición e invertir ──
	const TCHAR* Ejes[] = { TEXT("Sagital"), TEXT("Coronal"), TEXT("Axial") };
	const TCHAR* AyudaEjes[] = { TEXT("Corte sagital"), TEXT("Corte coronal"), TEXT("Corte axial") };
	const int32 Eje = C->EjeCorte();
	for (int32 i = 0; i < 3; ++i)
	{
		Pon(BotonBarra(Mayus(D->T(Ejes[i])).Left(1), D->T(AyudaEjes[i]),
			[WC, i]() { if (WC.IsValid()) { if (WC->EjeCorte() == i) { WC->QuitarCorte(); } else { WC->PonerCorte(i, 0.5f); } } },
			Eje == i ? ECorpusBoton::Seleccionado : ECorpusBoton::Normal), i == 0 ? E_2 : HUECO);
	}
	if (Eje >= 0)
	{
		Pon(SNew(SBox).WidthOverride(ANCHO_CORTE)
			[
				SNew(SSlider).Style(&EstiloDeslizador()).MinValue(0.f).MaxValue(1.f)
				.ToolTipText_Lambda([WC, WD]() { return FText::FromString(FString::Printf(TEXT("%s: %d %%"), WD.IsValid() ? *WD->T(TEXT("Posición del corte")) : TEXT(""), WC.IsValid() ? FMath::RoundToInt(100.f * WC->PosCorte()) : 50)); })
				.Value_Lambda([WC]() { return WC.IsValid() ? WC->PosCorte() : 0.5f; })
				.OnValueChanged_Lambda([WC](float V) { if (WC.IsValid() && WC->EjeCorte() >= 0) { WC->PonerCorte(WC->EjeCorte(), V); } })
			], E_2);
		Pon(BotonBarra(D->T(TEXT("Invertir")), D->T(TEXT("Enseña la otra mitad")),
			[WC]() { if (WC.IsValid()) { WC->InvertirCorte(); } }, C->CorteInvertido() ? ECorpusBoton::Seleccionado : ECorpusBoton::Normal), E_2);
	}
	Raya();

	// ── Restablecer: muestra todo y quita aislado, ocultas, corte, fantasma y pelado ──
	Pon(BotonBarra(D->T(TEXT("Restablecer")), D->T(TEXT("Restablecer: muestra todo y quita el corte, el fantasma y el pelado")),
		[this, WC]()
		{
			if (!WC.IsValid()) { return; }
			if (RelVistos.Num() > 0) { VerRelieves(TArray<int32>(), false); }   // apaga el fantasma que encendieron las marcas
			WC->MostrarTodo();
			WC->QuitarCorte();
			WC->Fantasma(false);
			PonerPelado(WC.Get(), 0);
		}, ECorpusBoton::Normal), E_2);

	CajaHerr->AddSlot().AutoHeight()[ Fila ];
	RehacerFicha();   // la ficha pinta el estado del mapa de origen e inserción
}

TSharedRef<SWidget> SCorpusInterfaz::BotonBarra(const FString& Texto, const FString& Ayuda, TFunction<void()> Accion, ECorpusBoton Papel, TAttribute<bool> Activo, const FString& AyudaInactivo) const
{
	const FLinearColor ColTexto = ColorTextoBoton(Papel);
	return ConFoco(SNew(SButton)
		.ButtonStyle(&EstiloBoton(Papel))
		.ContentPadding(FMargin(E_3, E_1))
		.HAlign(HAlign_Center).VAlign(VAlign_Center)
		.IsEnabled(Activo)
		// con el botón desactivado, la ayuda dice qué falta (p. ej. seleccionar una estructura)
		.ToolTipText_Lambda([Activo, Ayuda, AyudaInactivo]() { return FText::FromString((!AyudaInactivo.IsEmpty() && !Activo.Get()) ? AyudaInactivo : Ayuda); })
		.OnClicked_Lambda([Accion]() { Accion(); return FReply::Handled(); })
		[
			SNew(STextBlock).Text(FText::FromString(Texto)).Font(Letra(T_CUERPO, Papel == ECorpusBoton::Normal ? EPeso::Regular : EPeso::Media))
			.ColorAndOpacity_Lambda([Activo, ColTexto]() { return FSlateColor(Activo.Get() ? ColTexto : C_GRIS); })
		], &EstiloBoton(Papel));
}

void SCorpusInterfaz::RehacerVistas()
{
	UCorpusDatos* D = Datos();
	if (!D || !CajaVistas.IsValid()) { return; }
	CajaVistas->ClearChildren();
	TWeakObjectPtr<ACorpusJugador> WJ(Jugador);
	// cruceta: superior arriba, inferior abajo y, en medio, derecha · anterior · izquierda (la derecha del cuerpo a la izquierda
	// de quien mira de frente, como en una lámina); posterior en la esquina. Abreviatura en el botón y nombre completo en la ayuda.
	struct FVistaCruz { int32 Vista, Col, Fila; const TCHAR* Corto; const TCHAR* Largo; };
	const FVistaCruz Vs[] = {
		{4, 1, 0, TEXT("Sup."), TEXT("Vista superior (5)")},
		{2, 0, 1, TEXT("Dcha."), TEXT("Vista derecha (3)")},
		{0, 1, 1, TEXT("Ant."), TEXT("Vista anterior (1)")},
		{3, 2, 1, TEXT("Izda."), TEXT("Vista izquierda (4)")},
		{5, 1, 2, TEXT("Inf."), TEXT("Vista inferior (6)")},
		{1, 2, 2, TEXT("Post."), TEXT("Vista posterior (2)")},
	};
	TSharedRef<SUniformGridPanel> Cruz = SNew(SUniformGridPanel).SlotPadding(FMargin(1.f)).MinDesiredSlotWidth(ANCHO_VISTA).MinDesiredSlotHeight(BOTON_ALTO_MIN);
	for (const FVistaCruz& V : Vs)
	{
		const int32 Cual = V.Vista;
		Cruz->AddSlot(V.Col, V.Fila)
		[
			ConFoco(SNew(SButton).ButtonStyle(&EstiloBoton(ECorpusBoton::Normal)).ContentPadding(FMargin(E_1, E_1)).HAlign(HAlign_Center).VAlign(VAlign_Center)
				.ToolTipText(FText::FromString(D->T(V.Largo)))
				.OnClicked_Lambda([WJ, Cual]() { if (WJ.IsValid() && WJ->CamaraOrbital()) { WJ->CamaraOrbital()->Vista(Cual); } return FReply::Handled(); })
				[ SNew(STextBlock).Text(FText::FromString(D->T(V.Corto))).Font(Letra(T_SECUNDARIO, EPeso::Media)).ColorAndOpacity(FSlateColor(C_TINTA)) ], &EstiloBoton(ECorpusBoton::Normal))
		];
	}
	CajaVistas->AddSlot().AutoHeight()[ Cruz ];
}

int32 SCorpusInterfaz::ModoActivo() const
{
	if (bVerEst) { return 2; }
	const ACorpusCuerpo* C = Cuerpo();
	return (C && C->MovimientoDisponible() && (bVerMov || C->HayPostura())) ? 1 : 0;   // igual que la condición del panel de movimiento
}

void SCorpusInterfaz::PonerModo(int32 Modo)
{
	ACorpusCuerpo* C = Cuerpo();
	if (!C) { return; }
	if (Modo == 1 && !C->MovimientoDisponible()) { return; }
	// al salir de Movimiento el cuerpo vuelve al reposo (rango, marcha y ejercicio)
	if (Modo != 1 && (bVerMov || C->HayPostura())) { C->PonerMarcha(-1, 0.f); C->PonerEjercicio(-1, 0, 0.f); C->QuitarPostura(); }
	if (Modo == 2) { bVerMov = false; if (!bVerEst) { AbrirEstudio(true); } return; }
	bVerMov = Modo == 1;
	if (bVerEst) { AbrirEstudio(false); }   // ya llama a Reconstruir
	else { Reconstruir(); }
}

void SCorpusInterfaz::RehacerModos()
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!D || !C || !CajaModos.IsValid()) { return; }
	CajaModos->ClearChildren();
	const bool bMovOk = C->MovimientoDisponible();
	// un cuerpo sin movimiento (Visible Human) saca del modo: al volver al hombre no reaparece el panel sin pedirlo
	if (!bMovOk) { bVerMov = false; }
	const FString Nombres[3] = { D->T(TEXT("Explorar")), D->T(TEXT("Movimiento")), D->TE(TEXT("Estudiar")) };
	const FString Ayudas[3] = {
		D->T(TEXT("Explorar: capas, fichas y disección")),
		D->T(bMovOk ? TEXT("Movimiento: rangos articulares, marcha y ejercicios") : TEXT("Este cuerpo no tiene movimiento")),
		D->T(TEXT("Estudiar: lecciones, recorridos, glosario y preguntas")) };
	TSharedRef<SUniformGridPanel> Pestanas = SNew(SUniformGridPanel);
	for (int32 m = 0; m < 3; ++m)
	{
		Pestanas->AddSlot(m, 0)
		[
			ConFoco(SNew(SButton).ButtonStyle(&EstiloPestana()).ContentPadding(FMargin(E_2, E_2)).HAlign(HAlign_Center).VAlign(VAlign_Center)
				.IsEnabled(m != 1 || bMovOk)
				.ToolTipText(FText::FromString(Ayudas[m]))
				.OnClicked_Lambda([this, m]() { PonerModo(m); return FReply::Handled(); })
				[
					SNew(STextBlock).Text(FText::FromString(Nombres[m])).Font(Letra(T_CUERPO, EPeso::Media)).OverflowPolicy(ETextOverflowPolicy::Ellipsis)
					.ColorAndOpacity_Lambda([this, m]() { return FSlateColor(ModoActivo() == m ? C_TINTA : C_GRIS); })
				], &EstiloPestana())
		];
	}
	FilaModos = Pestanas;
	CajaModos->AddSlot().AutoHeight()
	[
		SNew(SBorder).BorderImage(Panel()).Padding(E_1)
		[
			SNew(SOverlay)
			+ SOverlay::Slot()[ Pestanas ]
			// subrayado de acento bajo la pestaña activa: Tick lo desliza (FPanelAnim no: aquí cambia la posición, no la visibilidad)
			+ SOverlay::Slot().HAlign(HAlign_Left).VAlign(VAlign_Bottom)
			[
				SAssignNew(Subrayado, SBox).HeightOverride(ALTO_SUBRAYADO).Visibility(EVisibility::HitTestInvisible)
				.WidthOverride_Lambda([this]() { return FOptionalSize(FMath::Max(AnchoPestana - 2.f * E_3, 8.f)); })
				[ SNew(SImage).Image(PincelSubrayado()) ]
			]
		]
	];
	Subrayado->SetRenderTransform(FSlateRenderTransform(FVector2D(ModoPos * AnchoPestana + E_3, 0.0)));
}

// ───────── Plegado automático y zona libre ─────────

void SCorpusInterfaz::PlegarPanel(bool bPlegar)
{
	bPanelPlegado = bPlegar;
	bPlegadoAuto = false;
	const ACorpusCuerpo* C = Cuerpo();
	// abierto a mano con la ficha o Estudiar a la vista: se respeta hasta que se cierren
	bAbiertoAMano = !bPlegar && (bVerEst || (C && !C->Seleccionada().IsEmpty()));
	ActualizarZonaLibre();
}

void SCorpusInterfaz::PlegadoAutomatico()
{
	const ACorpusCuerpo* C = Cuerpo();
	const bool bTapa = bVerEst || (C && !C->Seleccionada().IsEmpty());
	if (bTapa)
	{
		if (!bPanelPlegado && !bAbiertoAMano) { bPanelPlegado = true; bPlegadoAuto = true; }
	}
	else
	{
		bAbiertoAMano = false;
		if (bPlegadoAuto) { bPanelPlegado = false; bPlegadoAuto = false; }   // se cerró lo que lo plegó: vuelve
	}
}

void SCorpusInterfaz::ActualizarZonaLibre()
{
	ACorpusCamara* Cam = Jugador.IsValid() ? Jugador->CamaraOrbital() : nullptr;
	const double W = TamVista.X;
	if (!Cam || W < 100.0) { return; }
	// con el estado de destino (no el animado): la cámara ya se mueve con suavidad por su cuenta
	const auto Ve = [this](int32 i) { return Anim[i].W.IsValid() && Anim[i].Ver && Anim[i].Ver(); };
	const double Izq = bPanelPlegado ? 0.0 : M_PANTALLA + ANCHO_IZQ;
	double Der = 0.0;
	if (Ve(P_EST)) { Der = FMath::Max(Der, (double)(M_PANTALLA + ANCHO_EST)); }
	if (Ve(P_FICHA)) { Der = FMath::Max(Der, (double)(M_PANTALLA + ANCHO_FICHA)); }
	if (Ve(P_MOV)) { Der = FMath::Max(Der, (double)(M_PANTALLA + ANCHO_MOV)); }
	const double Libre = FMath::Max(W - Izq - Der, 0.3 * W);
	const double Centro = 0.5 * (Izq + (W - Der));
	// en vertical: el buscador arriba y la barra de disección abajo (en Estudiar no hay barra)
	const double H = FMath::Max(TamVista.Y, 100.0);
	const double Arriba = M_PANTALLA + (Anim[P_BUSCA].W.IsValid() ? Anim[P_BUSCA].W->GetDesiredSize().Y : 0.0);
	const double Abajo = Ve(P_BARRA) ? M_PANTALLA + ALTO_BARRA : 0.0;
	const double LibreY = FMath::Max(H - Arriba - Abajo, 0.5 * H);
	const double CentroY = 0.5 * (Arriba + (H - Abajo));
	Cam->PonerZonaLibre((float)(2.0 * Centro / W - 1.0), (float)(Libre / W), (float)(1.0 - 2.0 * CentroY / H), (float)(LibreY / H));
}

float SCorpusInterfaz::BordeIzq() const
{
	return M_PANTALLA + (Anim[P_IZQ].W.IsValid() ? Anim[P_IZQ].V : 0.f) * (ANCHO_IZQ + E_2);
}

float SCorpusInterfaz::BordeDer(bool bAbajo) const
{
	float D = 0.f;
	const auto Ocupa = [&](int32 i, float Ancho) { if (Anim[i].W.IsValid()) { D = FMath::Max(D, Anim[i].V * (Ancho + E_2)); } };
	Ocupa(P_EST, ANCHO_EST);
	// la ficha solo cuenta abajo si es tan larga que llega a la altura de la barra de disección
	const bool bFichaAbajo = Anim[P_FICHA].W.IsValid() && (float)Anim[P_FICHA].W->GetDesiredSize().Y + 2.f * M_PANTALLA + ALTO_BARRA + E_2 > (float)TamVista.Y;
	if (!bAbajo || bFichaAbajo) { Ocupa(P_FICHA, ANCHO_FICHA); }
	if (bAbajo) { Ocupa(P_MOV, ANCHO_MOV); }
	return M_PANTALLA + D;
}

void SCorpusInterfaz::AlCambiarPostura()
{
	// en reproducción la postura cambia en cada fotograma: el panel solo se rehace si cambian rango, movimiento o lado
	const ACorpusCuerpo* C = Cuerpo();
	if (!C) { return; }
	// una postura puesta desde fuera de la pestaña (QA «rom», «marcha», un enlace) también es el modo Movimiento: queda fijado,
	// y «Reposo» ya no saca del modo de golpe (antes la pestaña volvía a Explorar y el panel se cerraba)
	if (C->HayPostura() && !bVerEst && C->MovimientoDisponible()) { bVerMov = true; }
	if (ClaveMov() != MovPintado) { RehacerMovimiento(); }
}

// Con qué se pintó el panel de movimiento: modo (rango, marcha 1000+, ejercicio 2000+), movimiento o variante, y botones encendidos
FIntVector SCorpusInterfaz::ClaveMov() const
{
	const ACorpusCuerpo* C = Cuerpo();
	if (!C) { return FIntVector(-2, -2, -2); }
	if (C->Ejercicio() >= 0) { return FIntVector(2000 + C->Ejercicio(), C->VarianteDeEjercicio(), (C->EjercicioEnCurso() ? 16 : 0) + (C->EsEjercicioLento() ? 32 : 0) + (bEjTecnica ? 64 : 0)); }
	return FIntVector(C->PatronMarcha() >= 0 ? 1000 + C->PatronMarcha() : C->Rango(), C->Movimiento(), (C->LadoIzquierdo() ? 1 : 0) + (C->Reproduciendo() ? 2 : 0) + (C->MarchaEnCurso() ? 4 : 0) + (C->EsMarchaLenta() ? 8 : 0));
}

void SCorpusInterfaz::RehacerMovimiento()
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!D || !C || !CajaMov.IsValid()) { return; }
	MovPintado = ClaveMov();
	CajaMov->ClearChildren();
	if (!C->MovimientoDisponible()) { return; }
	TWeakObjectPtr<ACorpusCuerpo> WC(C);
	const TArray<FCorpusRango>& Rs = D->Rangos();
	const int32 Ri = C->Rango(), Mi = C->Movimiento();
	const bool bIzq = C->LadoIzquierdo();

	// modo: rango articular o marcha
	const bool bMarcha = C->PatronMarcha() >= 0;
	const int32 Ei = C->Ejercicio();
	const bool bEj = D->Ejercicios().IsValidIndex(Ei);
	const bool bPrueba = bEj && D->Ejercicios()[Ei].EsPrueba();   // pruebas ortopédicas (tools/unreal/pruebas.json): mismo motor que los ejercicios
	TWeakObjectPtr<ACorpusJugador> WJ(Jugador);
	// abre un ejercicio o una prueba con su vista y encuadra el cuerpo entero (en camilla el cuerpo cambia de sitio)
	const auto AbrirEj = [WC, WJ, D](int32 i)
	{
		if (!WC.IsValid() || !D->Ejercicios().IsValidIndex(i)) { return; }
		WC->QuitarPostura(); WC->PonerEjercicio(i, -1, 0.f); WC->ReproducirEjercicio(true);
		if (WJ.IsValid() && WJ->CamaraOrbital())
		{
			WJ->CamaraOrbital()->Vista(D->Ejercicios()[i].Vista);
			if (D->Ejercicios()[i].EsPrueba()) { WC->PonerEjercicio(i, -1, 55.f); WJ->CamaraOrbital()->Encuadrar(WC->Caja(FString())); WC->PonerEjercicio(i, -1, 0.f); }
		}
	};
	const int32 PrimerEj = D->Ejercicios().IndexOfByPredicate([](const FCorpusEjercicio& X) { return !X.EsPrueba(); });
	const int32 PrimeraPrueba = D->Ejercicios().IndexOfByPredicate([](const FCorpusEjercicio& X) { return X.EsPrueba(); });
	{
		// en una fila que se parte: «Amplitude articulaire · Marche · Exercice» no cabía siempre en una línea
		TSharedRef<SWrapBox> Modos = SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO));
		Modos->AddSlot()[ BotonSel(D->T(TEXT("Rango articular")), [WC]() { if (WC.IsValid()) { WC->PonerMarcha(-1, 0.f); WC->PonerEjercicio(-1, 0, 0.f); } }, !bMarcha && !bEj) ];
		if (D->PatronesMarcha().Num() > 0)
		{
			Modos->AddSlot()[ BotonSel(D->T(TEXT("Marcha")), [WC]() { if (WC.IsValid()) { WC->QuitarPostura(); WC->PonerMarcha(0, 0.f); WC->ReproducirMarcha(true); } }, bMarcha) ];
		}
		// ejercicios y pruebas ortopédicas horneados (movimiento.json → ejercicios): al entrar, la vista que piden
		if (PrimerEj >= 0) { Modos->AddSlot()[ BotonSel(D->TEj(TEXT("modo")), [AbrirEj, PrimerEj]() { AbrirEj(PrimerEj); }, bEj && !bPrueba) ]; }
		if (PrimeraPrueba >= 0) { Modos->AddSlot()[ BotonSel(D->TEj(TEXT("pruebas")), [AbrirEj, PrimeraPrueba]() { AbrirEj(PrimeraPrueba); }, bPrueba) ]; }
		CajaMov->AddSlot().AutoHeight().Padding(0, 0, 0, E_2)[ Modos ];
	}
	if (bEj)
	{
		const FCorpusEjercicio& E = D->Ejercicios()[Ei];
		const int32 Vi = C->VarianteDeEjercicio();
		TWeakObjectPtr<UCorpusDatos> WD(D);
		// ejercicio y variante (profundidad…)
		TSharedRef<SWrapBox> FilaE = SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO));
		if (bPrueba)
		{
			// pruebas: por región (rodilla, cadera…), en el orden en que llegan; la región de la prueba puesta, abierta
			TArray<FString> Regiones;
			for (const FCorpusEjercicio& X : D->Ejercicios()) { if (X.EsPrueba()) { Regiones.AddUnique(X.Region); } }
			TSharedRef<SWrapBox> FilaR = SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO));
			for (const FString& R : Regiones)
			{
				const int32 Primera = D->Ejercicios().IndexOfByPredicate([&R](const FCorpusEjercicio& X) { return X.EsPrueba() && X.Region == R; });
				FilaR->AddSlot()[ BotonSel(D->TEj(TEXT("reg_") + R), [AbrirEj, Primera]() { AbrirEj(Primera); }, R == E.Region) ];
			}
			CajaMov->AddSlot().AutoHeight().Padding(0, 0, 0, E_2)[ FilaR ];
			for (int32 i = 0; i < D->Ejercicios().Num(); ++i)
			{
				if (D->Ejercicios()[i].EsPrueba() && D->Ejercicios()[i].Region == E.Region) { FilaE->AddSlot()[ BotonSel(D->Tx(D->Ejercicios()[i].Nombre), [AbrirEj, i]() { AbrirEj(i); }, i == Ei) ]; }
			}
		}
		else
		{
			for (int32 i = 0; i < D->Ejercicios().Num(); ++i)
			{
				if (!D->Ejercicios()[i].EsPrueba()) { FilaE->AddSlot()[ BotonSel(D->Tx(D->Ejercicios()[i].Nombre), [WC, i]() { if (WC.IsValid()) { WC->PonerEjercicio(i, -1, 0.f); WC->ReproducirEjercicio(true); } }, i == Ei) ]; }
			}
		}
		if (E.Variantes.Num() > 1)
		{
			FilaE->AddSlot()[ SNew(SSpacer).Size(FVector2D(E_2, 1)) ];
			for (int32 v = 0; v < E.Variantes.Num(); ++v)
			{
				FilaE->AddSlot()[ BotonSel(D->Tx(E.Variantes[v].Nombre), [WC, Ei, v]() { if (WC.IsValid()) { WC->PonerEjercicio(Ei, v, WC->CicloDeEjercicio()); } }, v == Vi) ];
			}
		}
		CajaMov->AddSlot().AutoHeight()[ FilaE ];
		if (bPrueba && !E.Postura.IsEmpty())   // postura del paciente (supino, prono, decúbito lateral, de pie)
		{
			CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Txt(D->TEj(E.Postura), T_NOTA, C_AMBAR) ];
		}
		// fase del ciclo (excéntrica al bajar, isométrica abajo, concéntrica al subir) y qué ocurre en ella
		AnadirFase(
			[WC, WD, Ei]()
			{
				if (!WC.IsValid() || !WD.IsValid() || !WD->Ejercicios().IsValidIndex(Ei)) { return FText(); }
				const TArray<FCorpusFaseEj>& Fs = WD->Ejercicios()[Ei].Fases; const int32 F = WC->FaseDeEjercicio();
				if (!Fs.IsValidIndex(F)) { return FText(); }
				FString S = WD->Tx(Fs[F].Nombre);
				// el tipo de contracción, si el nombre de la fase no lo dice ya
				if (!Fs[F].Tipo.IsEmpty()) { const FString Tp = WD->TEj(Fs[F].Tipo); if (!S.Contains(Tp.ToLower())) { S += TEXT(" · ") + Tp; } }
				return FText::FromString(FString::Printf(TEXT("%s · %d %%"), *S, FMath::RoundToInt(WC->CicloDeEjercicio())));
			},
			[WC, WD, Ei]()
			{
				if (!WC.IsValid() || !WD.IsValid() || !WD->Ejercicios().IsValidIndex(Ei)) { return FText(); }
				const TArray<FCorpusFaseEj>& Fs = WD->Ejercicios()[Ei].Fases; const int32 F = WC->FaseDeEjercicio();
				return Fs.IsValidIndex(F) ? FText::FromString(WD->Tx(Fs[F].Texto)) : FText();
			});
		// ángulos de este instante (cadera, rodilla, tobillo, tronco…); en francés y alemán no caben en una línea
		if (E.Medidas.Num() > 0)
		{
			CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)
			[
				SNew(STextBlock).Font(Letra(T_NOTA, EPeso::Media)).ColorAndOpacity(FSlateColor(C_AMBAR)).AutoWrapText(true)
				.Text_Lambda([WC, WD, Ei]()
				{
					if (!WC.IsValid() || !WD.IsValid() || !WD->Ejercicios().IsValidIndex(Ei)) { return FText(); }
					const TArray<FCorpusTexto>& Ms = WD->Ejercicios()[Ei].Medidas; const TArray<float> V = WC->MedidasDeEjercicio();
					FString S;
					for (int32 i = 0; i < FMath::Min(Ms.Num(), V.Num()); ++i) { S += FString::Printf(TEXT("%s%s %d°"), i ? TEXT("  ·  ") : TEXT(""), *WD->Tx(Ms[i]), FMath::RoundToInt(V[i])); }
					return FText::FromString(S);
				})
			];
		}
		CajaMov->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)
		[
			FilaReproduccion(
				[WC]() { return WC.IsValid() ? WC->CicloDeEjercicio() : 0.f; },
				[WC](float V) { if (WC.IsValid()) { WC->ReproducirEjercicio(false); WC->PonerEjercicio(WC->Ejercicio(), WC->VarianteDeEjercicio(), V); } },
				C->EjercicioEnCurso(), [WC]() { if (WC.IsValid()) { WC->ReproducirEjercicio(!WC->EjercicioEnCurso()); } },
				C->EsEjercicioLento(), [WC]() { if (WC.IsValid()) { WC->EjercicioLento(!WC->EsEjercicioLento()); } },
				[WC]() { if (WC.IsValid()) { WC->PonerEjercicio(-1, 0, 0.f); } })
		];
		CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)
		[
			SNew(SHorizontalBox)
			+ SHorizontalBox::Slot().AutoWidth().Padding(0, 0, HUECO, 0)[ BotonSel(D->TEj(bPrueba ? TEXT("estructuras") : TEXT("musculos")), [this]() { bEjTecnica = false; RehacerMovimiento(); }, !bEjTecnica) ]
			+ SHorizontalBox::Slot().AutoWidth()[ BotonSel(D->TEj(TEXT("tecnica")), [this]() { bEjTecnica = true; RehacerMovimiento(); }, bEjTecnica) ]
		];
		if (bEjTecnica)
		{
			// técnica: qué trabaja, cómo se hace, qué observar, errores, progresiones y precauciones (textos de la web)
			TSharedRef<SVerticalBox> Tec = SNew(SVerticalBox);
			for (const auto& Par : E.Textos)
			{
				Seccion(Tec, D->Tx(Par.Key), E_2);
				Tec->AddSlot().AutoHeight()[ Txt(D->Tx(Par.Value), T_NOTA, C_TINTA) ];
			}
			CajaMov->AddSlot().AutoHeight().MaxHeight(330.f).Padding(0, E_1, 0, 0)
			[
				SNew(SScrollBox).ScrollBarStyle(&EstiloRollo()).ScrollBarThickness(GROSOR_ROLLO) + SScrollBox::Slot()[ Tec ]
			];
		}
		else
		{
			// músculos: cada grupo con su intensidad en este instante (barra) y el tipo de contracción en esta fase
			TSharedRef<SVerticalBox> Ley = SNew(SVerticalBox);
			for (int32 g = 0; g < E.Grupos.Num(); ++g)
			{
				const FCorpusGrupoEj& G = E.Grupos[g];
				const auto Nivel = [WC, g]() { return WC.IsValid() ? WC->NivelDeGrupoEj(g) : 0.f; };
				Ley->AddSlot().AutoHeight().Padding(0, 2)
				[
					FilaGrupoMuscular(D->Tx(G.Nombre), D->Tx(G.Texto), ANCHO_BARRA_EJ, Nivel, Nivel,
						[Nivel]() { return ACorpusCuerpo::ColorDeIntensidad(Nivel()); },
						[WC, WD, Ei, g]()
						{
							if (!WC.IsValid() || !WD.IsValid() || !WD->Ejercicios().IsValidIndex(Ei) || !WD->Ejercicios()[Ei].Grupos.IsValidIndex(g)) { return FText(); }
							const TArray<FString>& Tp = WD->Ejercicios()[Ei].Grupos[g].Tipo; const int32 F = WC->FaseDeEjercicio();
							return (Tp.IsValidIndex(F) && !Tp[F].IsEmpty()) ? FText::FromString(WD->TEj(Tp[F])) : FText();
						})
				];
			}
			CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Ley ];
		}
		CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Txt(D->TEj(bPrueba ? TEXT("leyenda_pruebas") : TEXT("leyenda")), T_SECUNDARIO, C_GRIS) ];
		return;
	}
	if (bMarcha)
	{
		const TArray<FCorpusPatronMarcha>& Ps = D->PatronesMarcha();
		const int32 Pi = C->PatronMarcha();
		TSharedRef<SWrapBox> FilaP = SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO));
		for (int32 i = 0; i < Ps.Num(); ++i)
		{
			FilaP->AddSlot()[ BotonSel(D->T(Ps[i].Nombre), [WC, i]() { if (WC.IsValid()) { WC->PonerMarcha(i, WC->CicloDeMarcha()); } }, i == Pi) ];
		}
		CajaMov->AddSlot().AutoHeight()[ FilaP ];
		TWeakObjectPtr<UCorpusDatos> WD(D);
		// fase del ciclo (del miembro derecho) y qué ocurre en ella
		AnadirFase(
			[WC, WD]() { if (!WC.IsValid() || !WD.IsValid()) { return FText(); } const int32 F = WC->FaseDeMarcha(); if (!WD->FasesMarcha().IsValidIndex(F)) { return FText(); }
				return FText::FromString(FString::Printf(TEXT("%s · %d %%"), *WD->T(WD->FasesMarcha()[F].Nombre), FMath::RoundToInt(WC->CicloDeMarcha()))); },
			[WC, WD]() { if (!WC.IsValid() || !WD.IsValid()) { return FText(); } const int32 F = WC->FaseDeMarcha(); return WD->FasesMarcha().IsValidIndex(F) ? FText::FromString(WD->T(WD->FasesMarcha()[F].Texto)) : FText(); });
		if (Ps.IsValidIndex(Pi) && !Ps[Pi].Texto.IsEmpty()) { CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Txt(D->T(Ps[Pi].Texto), T_NOTA, C_GRIS) ]; }
		CajaMov->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)
		[
			FilaReproduccion(
				[WC]() { return WC.IsValid() ? WC->CicloDeMarcha() : 0.f; },
				[WC](float V) { if (WC.IsValid()) { WC->ReproducirMarcha(false); WC->PonerMarcha(WC->PatronMarcha(), V); } },
				C->MarchaEnCurso(), [WC]() { if (WC.IsValid()) { WC->ReproducirMarcha(!WC->MarchaEnCurso()); } },
				C->EsMarchaLenta(), [WC]() { if (WC.IsValid()) { WC->MarchaLenta(!WC->EsMarchaLenta()); } },
				[WC]() { if (WC.IsValid()) { WC->PonerMarcha(-1, 0.f); } })
		];
		// gráficas de ángulos del ciclo (sagital y frontal) con la marcha normal de referencia
		if (Ps.IsValidIndex(Pi) && Ps[Pi].Curvas.Num() > 0)
		{
			TSharedRef<SCorpusGraficaMarcha> Graf = SNew(SCorpusGraficaMarcha);
			Graf->Cuerpo = WC; Graf->Datos = WD;
			CajaMov->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ SNew(SBorder).BorderImage(Tarjeta()).Padding(FMargin(E_3, E_2))[ Graf ] ];
			CajaMov->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ Txt(D->T(TEXT("Ángulos del miembro derecho (°). Gris: marcha normal. Raya: despegue (60 %).")), T_SECUNDARIO, C_GRIS) ];
		}
		// leyenda: cada grupo muscular con su intensidad en este instante (barra) y el tipo de contracción (miembro derecho)
		{
			TSharedRef<SVerticalBox> Ley = SNew(SVerticalBox);
			for (int32 g = 0; g < D->GruposMarcha().Num(); ++g)
			{
				const FCorpusGrupoMarcha& G = D->GruposMarcha()[g];
				const auto Nivel = [WC, g]() { return WC.IsValid() ? WC->NivelDeGrupo(g) : 0.f; };
				Ley->AddSlot().AutoHeight().Padding(0, 2)
				[
					FilaGrupoMuscular(D->T(G.Nombre), D->T(G.Texto), ANCHO_BARRA_MARCHA, Nivel,
						[Nivel]() { return Nivel() / 0.6f; },   // la barra se llena al 60 % de actividad (como antes)
						[Nivel]() { return ACorpusCuerpo::ColorDeNivel(Nivel()); },
						[WC, WD, g]()
						{
							if (!WC.IsValid() || !WD.IsValid()) { return FText(); }
							const FString T = WC->TipoDeGrupo(g);
							return FText::FromString(T == TEXT("exc") ? WD->T(TEXT("Excéntrica")) : T == TEXT("con") ? WD->T(TEXT("Concéntrica")) : T == TEXT("iso") ? WD->T(TEXT("Isométrica")) : FString());
						})
				];
			}
			CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Ley ];
		}
		CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Txt(D->T(TEXT("Actividad muscular: amarillo (poca) → magenta (mucha). Datos de laboratorio: Fukuchi 2018, Schreiber 2019, Lencioni 2019.")), T_SECUNDARIO, C_GRIS) ];
		return;
	}
	// goniómetro: el ángulo actual en grande, el máximo del movimiento y el transportador
	if (Rs.IsValidIndex(Ri) && Rs[Ri].Movs.IsValidIndex(Mi))
	{
		TSharedRef<SCorpusGonio> Gonio = SNew(SCorpusGonio);
		Gonio->Cuerpo = WC;
		FString Titulo = D->T(Rs[Ri].Nombre) + TEXT(" · ") + D->NombreMov(Rs[Ri].Movs[Mi]);
		if (Rs[Ri].bLados) { Titulo += TEXT(" · ") + D->T(bIzq ? TEXT("Izquierdo") : TEXT("Derecho")); }
		CajaMov->AddSlot().AutoHeight().Padding(0, 0, 0, E_3)
		[
			SNew(SBorder).BorderImage(Tarjeta()).Padding(FMargin(E_3, E_2))
			[
				SNew(SHorizontalBox)
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)[ Gonio ]
				+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center).Padding(E_4, 0, 0, 0)
				[
					SNew(SVerticalBox)
					+ SVerticalBox::Slot().AutoHeight()[ Etiqueta(Titulo) ]
					+ SVerticalBox::Slot().AutoHeight().Padding(0, E_1, 0, 0)
					[
						SNew(STextBlock).Font(Letra(T_GONIO, EPeso::Negrita)).ColorAndOpacity(FSlateColor(C_TINTA))
						.Text_Lambda([WC]() { return WC.IsValid() ? FText::FromString(FString::Printf(TEXT("%d°"), FMath::RoundToInt(WC->Grados()))) : FText(); })
					]
					+ SVerticalBox::Slot().AutoHeight()
					[
						SNew(STextBlock).Font(Letra(T_SECCION, EPeso::Media)).ColorAndOpacity(FSlateColor(C_AMBAR))
						.Text_Lambda([WC, WDm = TWeakObjectPtr<UCorpusDatos>(D)]() { return WC.IsValid() ? FText::FromString(FString::Printf(TEXT("%s %d°  ·  %d %%"), WDm.IsValid() ? *WDm->T(TEXT("máx.")) : TEXT("máx."), FMath::RoundToInt(WC->GradosMax()), WC->GradosMax() > 0.f ? FMath::RoundToInt(100.f * WC->Grados() / WC->GradosMax()) : 0)) : FText(); })
					]
				]
			]
		];
	}
	TSharedRef<SWrapBox> FilaR = SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO));
	for (int32 i = 0; i < Rs.Num(); ++i)
	{
		FilaR->AddSlot()[ BotonSel(D->T(Rs[i].Nombre), [WC, i, bIzq]() { if (WC.IsValid()) { WC->Reproducir(false); WC->PonerRango(i, 0, bIzq, 0.f); } }, i == Ri) ];
	}
	CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ FilaR ];
	if (!Rs.IsValidIndex(Ri)) { return; }

	const FCorpusRango& R = Rs[Ri];
	TSharedRef<SWrapBox> FilaM = SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO));
	for (int32 m = 0; m < R.Movs.Num(); ++m)
	{
		FilaM->AddSlot()[ BotonSel(D->NombreMov(R.Movs[m]), [WC, Ri, m, bIzq]() { if (WC.IsValid()) { WC->Reproducir(false); WC->PonerRango(Ri, m, bIzq, 0.f); } }, m == Mi) ];
	}
	CajaMov->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ FilaM ];
	// nota del movimiento (rangos_extra.json): rotación automática de la rodilla, posición de medida… (nota clínica: 11 pt)
	if (R.Movs.IsValidIndex(Mi)) { const FString Nota = D->NotaMov(R.Movs[Mi]); if (!Nota.IsEmpty()) { CajaMov->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Txt(Nota, T_NOTA, C_GRIS) ]; } }

	// lado: en las articulaciones pares, derecho o izquierdo; en el tronco y el cuello, el sentido de la inclinación o el giro.
	// Va en su propia fila: junto al deslizador y los botones se salía del panel con «Hacia la izquierda».
	if (R.Movs.IsValidIndex(Mi) && R.Movs[Mi].Izquierdo.Num() > 0)
	{
		const TCHAR* LD = R.bLados ? TEXT("Derecho") : TEXT("Hacia la derecha");
		const TCHAR* LI = R.bLados ? TEXT("Izquierdo") : TEXT("Hacia la izquierda");
		CajaMov->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)
		[
			SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO))
			+ SWrapBox::Slot()[ BotonSel(D->T(LD), [WC, Ri, Mi]() { if (WC.IsValid()) { WC->PonerRango(Ri, Mi, false, WC->Grados()); } }, !bIzq) ]
			+ SWrapBox::Slot()[ BotonSel(D->T(LI), [WC, Ri, Mi]() { if (WC.IsValid()) { WC->PonerRango(Ri, Mi, true, WC->Grados()); } }, bIzq) ]
		];
	}
	TSharedRef<SHorizontalBox> Fila = SNew(SHorizontalBox);
	Fila->AddSlot().FillWidth(1.f).VAlign(VAlign_Center)
	[
		SNew(SSlider).Style(&EstiloDeslizador()).MinValue(0.f).MaxValue(1.f)
		.ToolTipText_Lambda([WC]() { return FText::FromString(FString::Printf(TEXT("%d %%"), WC.IsValid() && WC->GradosMax() > 0.f ? FMath::RoundToInt(100.f * WC->Grados() / WC->GradosMax()) : 0)); })
		.Value_Lambda([WC]() { return WC.IsValid() && WC->GradosMax() > 0.f ? WC->Grados() / WC->GradosMax() : 0.f; })
		.OnValueChanged_Lambda([WC](float V) { if (WC.IsValid()) { WC->Reproducir(false); WC->PonerRango(WC->Rango(), WC->Movimiento(), WC->LadoIzquierdo(), V * WC->GradosMax()); } })
	];
	Fila->AddSlot().AutoWidth().VAlign(VAlign_Center).Padding(E_3, 0)
	[
		SNew(SBox).WidthOverride(96.f)
		[
			SNew(STextBlock).Font(Letra(T_BUSCADOR, EPeso::Media)).ColorAndOpacity(FSlateColor(C_TINTA))
			.Text_Lambda([WC]() { return WC.IsValid() ? FText::FromString(FString::Printf(TEXT("%d° / %d°"), FMath::RoundToInt(WC->Grados()), FMath::RoundToInt(WC->GradosMax()))) : FText(); })
		]
	];
	Fila->AddSlot().AutoWidth().VAlign(VAlign_Center)[ Boton(D->T(C->Reproduciendo() ? TEXT("Pausa") : TEXT("Reproducir")), [WC]() { if (WC.IsValid()) { WC->Reproducir(!WC->Reproduciendo()); } }, ECorpusBoton::Principal) ];
	Fila->AddSlot().AutoWidth().VAlign(VAlign_Center).Padding(HUECO, 0, 0, 0)[ Boton(D->T(TEXT("Reposo")), [WC]() { if (WC.IsValid()) { WC->QuitarPostura(); } }) ];
	CajaMov->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ Fila ];
}

TSharedRef<SWidget> SCorpusInterfaz::FilaReproduccion(TFunction<float()> Ciclo, TFunction<void(float)> AlMover, bool bEnCurso, TFunction<void()> Alternar,
	bool bLento, TFunction<void()> Lento, TFunction<void()> Reposo) const
{
	UCorpusDatos* D = Datos();
	const auto Tr = [D](const TCHAR* S) { return D ? D->T(S) : FString(S); };
	TSharedRef<SHorizontalBox> Fila = SNew(SHorizontalBox);
	Fila->AddSlot().FillWidth(1.f).VAlign(VAlign_Center)
	[
		SNew(SSlider).Style(&EstiloDeslizador()).MinValue(0.f).MaxValue(99.9f)
		.ToolTipText_Lambda([Ciclo]() { return FText::FromString(FString::Printf(TEXT("%d %%"), FMath::RoundToInt(Ciclo()))); })
		.Value_Lambda([Ciclo]() { return Ciclo(); })
		.OnValueChanged_Lambda([AlMover](float V) { AlMover(V); })
	];
	Fila->AddSlot().AutoWidth().VAlign(VAlign_Center).Padding(E_3, 0, 0, 0)[ Boton(Tr(bEnCurso ? TEXT("Pausa") : TEXT("Reproducir")), MoveTemp(Alternar), ECorpusBoton::Principal) ];
	Fila->AddSlot().AutoWidth().VAlign(VAlign_Center).Padding(HUECO, 0, 0, 0)[ BotonSel(Tr(TEXT("Cámara lenta")), MoveTemp(Lento), bLento) ];
	Fila->AddSlot().AutoWidth().VAlign(VAlign_Center).Padding(HUECO, 0, 0, 0)[ Boton(Tr(TEXT("Reposo")), MoveTemp(Reposo)) ];
	return Fila;
}

void SCorpusInterfaz::AnadirFase(TFunction<FText()> Titulo, TFunction<FText()> Texto)
{
	if (!CajaMov.IsValid()) { return; }
	// el nombre de la fase se parte en dos líneas si hace falta (en francés y alemán no siempre cabía en una)
	CajaMov->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)
	[
		SNew(STextBlock).Font(Letra(T_SECCION, EPeso::Media)).ColorAndOpacity(FSlateColor(C_TINTA)).AutoWrapText(true)
		.Text_Lambda([Titulo]() { return Titulo(); })
	];
	CajaMov->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)
	[
		SNew(STextBlock).Font(Letra(T_CUERPO)).ColorAndOpacity(FSlateColor(C_TINTA)).AutoWrapText(true)
		.Text_Lambda([Texto]() { return Texto(); })
	];
}

void SCorpusInterfaz::RehacerCapas()
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!D || !C || !CajaCapas.IsValid()) { return; }
	if ((uint8)C->Cuerpo() != CuerpoPintado) { Reconstruir(); return; }   // cambió el cuerpo: también la barra
	CajaCapas->ClearChildren();
	TWeakObjectPtr<ACorpusCuerpo> WC(C);
	TWeakObjectPtr<UCorpusDatos> WD(D);
	// grupos en el orden de la tabla de capas, solo con las capas que existen en este cuerpo
	TArray<TPair<FString, TArray<const FCorpusCapa*>>> Grupos;
	for (const FCorpusCapa& Capa : D->Capas())
	{
		if (!C->CapaDisponible(Capa.Clave)) { continue; }
		if (Grupos.Num() == 0 || Grupos.Last().Key != Capa.Grupo) { Grupos.Emplace(Capa.Grupo, TArray<const FCorpusCapa*>()); }
		Grupos.Last().Value.Add(&Capa);
	}
	for (int32 gi = 0; gi < Grupos.Num(); ++gi)
	{
		const FString NombreGrupo = Grupos[gi].Key;
		TArray<FString> Claves;
		for (const FCorpusCapa* Cp : Grupos[gi].Value) { Claves.Add(Cp->Clave); }
		const bool bPlegado = GruposPlegados.Contains(NombreGrupo);
		// cabecera del grupo: chevrón, nombre y «capas a la vista / capas del grupo»; pulsarla pliega o despliega
		const auto Visibles = [WC, Claves]() { int32 N = 0; if (WC.IsValid()) { for (const FString& K : Claves) { N += WC->CapaVisible(K) ? 1 : 0; } } return N; };
		CajaCapas->AddSlot().AutoHeight().Padding(0, gi == 0 ? 0.f : E_2, 0, E_1)
		[
			SNew(SButton).ButtonStyle(&EstiloPestana()).ContentPadding(FMargin(E_1, E_1))
			.ToolTipText_Lambda([WD, Visibles, Claves]() { return FText::FromString(FString::Printf(TEXT("%d/%d %s"), Visibles(), Claves.Num(), WD.IsValid() ? *WD->T(TEXT("capas a la vista")) : TEXT(""))); })
			.OnClicked_Lambda([this, NombreGrupo]()
			{
				if (GruposPlegados.Contains(NombreGrupo)) { GruposPlegados.Remove(NombreGrupo); } else { GruposPlegados.Add(NombreGrupo); }
				RehacerCapas();
				return FReply::Handled();
			})
			[
				SNew(SHorizontalBox)
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, E_2, 0)[ SNew(SBox).WidthOverride(10.f).HAlign(HAlign_Center)[ Chevron(!bPlegado, C_GRIS) ] ]
				+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)[ Etiqueta(D->T(NombreGrupo)) ]
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(E_2, 0, 0, 0)
				[
					SNew(STextBlock).Font(Letra(T_SECUNDARIO, EPeso::Media)).ColorAndOpacity(FSlateColor(C_GRIS))
					.Text_Lambda([Visibles, Claves]() { return FText::FromString(FString::Printf(TEXT("%d/%d"), Visibles(), Claves.Num())); })
				]
			]
		];
		if (bPlegado) { continue; }
	for (const FCorpusCapa* CapaP : Grupos[gi].Value)
	{
		const FCorpusCapa& Capa = *CapaP;
		const FString Clave = Capa.Clave;
		// la opacidad solo se ve al pasar el ratón por la fila o mientras se arrastra; si no, el nombre usa todo el ancho
		const TSharedRef<SBorder> FilaCapa = SNew(SBorder).BorderImage(Panel2()).Padding(FMargin(E_2, HUECO));
		const TWeakPtr<SBorder> WFila(FilaCapa);
		const TSharedRef<bool> bArrastra = MakeShared<bool>(false);
		const auto VerOpacidad = [this, WFila, bArrastra, Clave]()
		{
			const TSharedPtr<SBorder> F = WFila.Pin();
			return (*bArrastra || (F.IsValid() && F->IsHovered()) || QaOpacidad == Clave) ? EVisibility::Visible : EVisibility::Collapsed;
		};
		CajaCapas->AddSlot().AutoHeight().Padding(0, 2)[ FilaCapa ];
		FilaCapa->SetContent
		(
				SNew(SHorizontalBox)
				// la fila entera (casilla, color y nombre) enciende o apaga la capa
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)
				[
					SNew(SCheckBox).Style(&EstiloCasilla())
					.IsChecked_Lambda([WC, Clave]() { return WC.IsValid() && WC->CapaVisible(Clave) ? ECheckBoxState::Checked : ECheckBoxState::Unchecked; })
					.OnCheckStateChanged_Lambda([WC, Clave](ECheckBoxState E) { if (WC.IsValid()) { WC->MostrarCapa(Clave, E == ECheckBoxState::Checked); } })
				]
				// color y nombre en su propia columna (con ancho limitado: el nombre termina en «…» antes del deslizador);
				// pulsarlos también enciende o apaga la capa
				+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center).Padding(E_2, 0, 0, 0)
				[
					SNew(SButton).ButtonStyle(&FCoreStyle::Get().GetWidgetStyle<FButtonStyle>("NoBorder")).ContentPadding(0)
					.Clipping(EWidgetClipping::ClipToBounds)
					.OnClicked_Lambda([WC, Clave]() { if (WC.IsValid()) { WC->MostrarCapa(Clave, !WC->CapaVisible(Clave)); } return FReply::Handled(); })
					[
						SNew(SHorizontalBox)
						+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, E_2, 0)
						[
							SNew(SBox).WidthOverride(12.f).HeightOverride(12.f)[ SNew(SImage).Image(Punto()).ColorAndOpacity(Capa.Color) ]
						]
						+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)[ TxtLinea(D->T(Capa.Nombre), T_CUERPO, C_TINTA) ]
					]
				]
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(E_2, 0, 0, 0)
				[
					SNew(SBox).WidthOverride(ANCHO_OPACIDAD).Visibility_Lambda(VerOpacidad)
					[
						SNew(SSlider).Style(&EstiloDeslizador()).MinValue(0.05f).MaxValue(1.f).StepSize(0.05f).MouseUsesStep(true)
						.ToolTipText_Lambda([WC, WD, Clave]() { return FText::FromString(FString::Printf(TEXT("%s: %d %%"), WD.IsValid() ? *WD->T(TEXT("Opacidad")) : TEXT(""), FMath::RoundToInt(100.f * (WC.IsValid() ? WC->OpacidadDeCapa(Clave) : 1.f)))); })
						.Value_Lambda([WC, Clave]() { return WC.IsValid() ? WC->OpacidadDeCapa(Clave) : 1.f; })
						.OnValueChanged_Lambda([WC, Clave](float V) { if (WC.IsValid()) { WC->OpacidadCapa(Clave, V); } })
						.OnMouseCaptureBegin_Lambda([bArrastra]() { *bArrastra = true; })
						.OnMouseCaptureEnd_Lambda([bArrastra]() { *bArrastra = false; })
					]
				]
				// el porcentaje a la derecha del deslizador
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center)
				[
					SNew(SBox).WidthOverride(ANCHO_PORCENTAJE).HAlign(HAlign_Right).Visibility_Lambda(VerOpacidad)
					[
						SNew(STextBlock).Font(Letra(T_SECUNDARIO)).ColorAndOpacity(FSlateColor(C_GRIS))
						.Text_Lambda([WC, Clave]() { return FText::FromString(FString::Printf(TEXT("%d %%"), FMath::RoundToInt(100.f * (WC.IsValid() ? WC->OpacidadDeCapa(Clave) : 1.f)))); })
					]
				]
		);
	}
	}
	// (pelar capas por profundidad pasó a la barra de disección: − / +)
}

bool SCorpusInterfaz::Qa(const FString& Verbo, const FString& Resto)
{
	// panel <0|1>: pliega (0) o abre (1) el panel izquierdo
	// (como los botones « y »: abrirlo a mano con una ficha a la vista impide que se vuelva a plegar solo)
	if (Verbo == TEXT("panel")) { PlegarPanel(Resto == TEXT("0")); return true; }
	// texto <90|100|125|150>: «Tamaño del texto» (se guarda en la configuración del usuario, como al pulsar el botón)
	if (Verbo == TEXT("texto")) { PonerTamTexto(FCString::Atoi(*Resto)); Reconstruir(); return true; }
	// movimiento <0|1>: modo Movimiento (1) o vuelta a Explorar (0), como la barra de modos
	if (Verbo == TEXT("movimiento")) { PonerModo(Resto != TEXT("0") ? 1 : 0); return true; }
	// modo <explorar|movimiento|estudiar>: la barra de modos (también 0, 1, 2)
	if (Verbo == TEXT("modo"))
	{
		const int32 M = Resto.StartsWith(TEXT("mov")) || Resto == TEXT("1") ? 1 : Resto.StartsWith(TEXT("est")) || Resto == TEXT("2") ? 2 : 0;
		PonerModo(M);
		return true;
	}
	// menu <idioma|ajustes> <0|1>: abre (1) o cierra (0) el menú desplegable de la cabecera (si el panel está plegado, lo abre)
	if (Verbo == TEXT("menu"))
	{
		FString Cual, Valor;
		if (!Resto.Split(TEXT(" "), &Cual, &Valor)) { Cual = Resto; Valor = TEXT("1"); }
		const bool bAbrir = Valor.TrimStartAndEnd() != TEXT("0");
		if (bAbrir && bPanelPlegado) { PlegarPanel(false); }
		const TSharedPtr<SComboButton> M = Cual.StartsWith(TEXT("aj")) ? MenuAjustes : MenuIdioma;
		if (M.IsValid()) { M->SetIsOpen(bAbrir, /*bFocusMenu*/ false); }
		return true;
	}
	// grupo <clave de capa o nombre del grupo> <0|1>: pliega (0) o despliega (1) un grupo de capas
	// (grupo muscular 0 → «Aparato locomotor»; grupo circulacion 0)
	if (Verbo == TEXT("grupo"))
	{
		UCorpusDatos* D = Datos();
		FString Cual, Valor;
		if (!Resto.Split(TEXT(" "), &Cual, &Valor)) { Cual = Resto; Valor = TEXT("0"); }
		FString Nombre;
		if (D)
		{
			if (const FCorpusCapa* Cp = D->Capa(Cual)) { Nombre = Cp->Grupo; }
			else
			{
				const FString Q = UCorpusDatos::Plano(Cual);
				for (const FCorpusCapa& Cp2 : D->Capas()) { if (UCorpusDatos::Plano(Cp2.Grupo).Contains(Q)) { Nombre = Cp2.Grupo; break; } }
			}
		}
		if (!Nombre.IsEmpty())
		{
			if (Valor.TrimStartAndEnd() == TEXT("0")) { GruposPlegados.Add(Nombre); } else { GruposPlegados.Remove(Nombre); }
			RehacerCapas();
		}
		return true;
	}
	// verop <clave|off>: deja a la vista el deslizador de opacidad de esa capa (en la captura no hay ratón encima)
	if (Verbo == TEXT("verop")) { QaOpacidad = Resto == TEXT("off") ? FString() : Resto; return true; }
	// zona: anota en el registro la zona libre que se le pasa a la cámara (comprobar el encuadre con paneles abiertos)
	if (Verbo == TEXT("zona"))
	{
		const auto Ve = [this](int32 i) { return Anim[i].Ver && Anim[i].Ver(); };
		UE_LOG(LogTemp, Display, TEXT("CorpusQa zona: vista %.0f x %.0f · plegado %d · ficha %d · estudio %d · movimiento %d · borde izq %.0f · der %.0f / abajo %.0f"),
			TamVista.X, TamVista.Y, bPanelPlegado ? 1 : 0, Ve(P_FICHA) ? 1 : 0, Ve(P_EST) ? 1 : 0, Ve(P_MOV) ? 1 : 0, BordeIzq(), BordeDer(false), BordeDer(true));
		// geometría real (px absolutos) de los paneles flotantes: para depurar su colocación
		const TCHAR* Nom[] = { TEXT("izq"), TEXT("mini"), TEXT("busca"), TEXT("mov"), TEXT("ficha"), TEXT("est"), TEXT("barra"), TEXT("vistas") };
		const int32 Idx[] = { P_IZQ, P_MINI, P_BUSCA, P_MOV, P_FICHA, P_EST, P_BARRA, P_VISTAS };
		for (int32 k = 0; k < 8; ++k)
		{
			if (!Anim[Idx[k]].W.IsValid()) { continue; }
			const FGeometry& G = Anim[Idx[k]].W->GetCachedGeometry();
			UE_LOG(LogTemp, Display, TEXT("CorpusQa zona %s: x %.0f y %.0f · %.0f x %.0f px · deseado %.0f x %.0f · V %.2f · vis %s"), Nom[k],
				G.GetAbsolutePosition().X, G.GetAbsolutePosition().Y, G.GetAbsoluteSize().X, G.GetAbsoluteSize().Y,
				Anim[Idx[k]].W->GetDesiredSize().X, Anim[Idx[k]].W->GetDesiredSize().Y, Anim[Idx[k]].V, *Anim[Idx[k]].W->GetVisibility().ToString());
		}
		return true;
	}
	// esc: lo mismo que la tecla Esc (resultados → ficha → Estudiar)
	if (Verbo == TEXT("esc")) { if (!CerrarConEsc()) { if (ACorpusCuerpo* C = Cuerpo()) { C->MostrarTodo(); } } return true; }
	// animlenta <factor>: ralentiza las animaciones de la interfaz (1 = normal) para fotografiarlas a mitad de camino
	if (Verbo == TEXT("animlenta")) { EscalaAnim = FMath::Clamp(FCString::Atof(*Resto), 0.01f, 1.f); EscalaAnimGlobal = EscalaAnim; return true; }
	// examen <n|fin> · responder <pregunta> <opción>: lo mismo que «estudio examen …» y «estudio responder …» (entrada abierta)
	if (Verbo == TEXT("examen") || Verbo == TEXT("responder")) { QaEstudio(Verbo + TEXT(" ") + Resto); return true; }
	// vision <0-3> [sim]: visión de color (0 normal · 1 deuteranopía · 2 protanopía · 3 tritanopía), como el menú «Aa».
	// Con «sim» no corrige: enseña cómo se ve con esa deficiencia (para revisar el contraste) y no se guarda.
	if (Verbo == TEXT("vision"))
	{
		TArray<FString> A; Resto.ParseIntoArrayWS(A);
		const bool bSim = A.Num() > 1 && A[1] == TEXT("sim");
		PonerVision(A.Num() > 0 ? FCString::Atoi(*A[0]) : 0, !bSim, bSim);
		Reconstruir();
		return true;
	}
	// bajarficha <px|fin|0>: desplaza el contenido de la ficha (para fotografiar los enlaces del pie)
	if (Verbo == TEXT("bajarficha"))
	{
		if (RolloFicha.IsValid()) { if (Resto == TEXT("fin")) { RolloFicha->ScrollToEnd(); } else { RolloFicha->SetScrollOffset(FCString::Atof(*Resto)); } }
		return true;
	}
	// verlos <n|todos|off>: despliega («Ver los N») el grupo n de enlaces a Estudiar de la ficha (desde 0), todos o ninguno
	if (Verbo == TEXT("verlos"))
	{
		if (Resto == TEXT("off")) { EnlacesAbiertos.Reset(); }
		else if (Resto == TEXT("todos")) { for (const int32 M : EnlacesGrupos) { EnlacesAbiertos.Add(M); } }
		else { const int32 N = FCString::Atoi(*Resto); if (EnlacesGrupos.IsValidIndex(N)) { EnlacesAbiertos.Add(EnlacesGrupos[N]); } }
		RehacerFicha();
		return true;
	}
	// tecnica <0|1>: en el modo «Ejercicio», la lista de músculos (0) o los textos de técnica y errores (1)
	if (Verbo == TEXT("tecnica")) { bEjTecnica = Resto != TEXT("0"); RehacerMovimiento(); return true; }
	// enlace <n>: pulsa el enésimo botón «Estudiar» de la ficha de la pieza seleccionada
	if (Verbo == TEXT("enlace"))
	{
		const int32 N = FCString::Atoi(*Resto);
		if (EnlacesFicha.IsValidIndex(N)) { const FIntVector4 E = EnlacesFicha[N]; AbrirEnlace(E); }
		return true;
	}
	// relieve <todos|off|n|texto>: marca los relieves del hueso seleccionado (n = número en la lista de la ficha, desde 0;
	// texto = parte de su nombre en español o inglés)
	if (Verbo == TEXT("relieve"))
	{
		UCorpusDatos* D = Datos(); ACorpusCuerpo* C = Cuerpo();
		TArray<int32> Cuales;
		const TArray<FCorpusRelieve> Vacio;
		const TArray<FCorpusRelieve>& Rs = (D && C) ? D->Relieves(C->Seleccionada()) : Vacio;
		if (Resto == TEXT("todos")) { for (int32 i = 0; i < Rs.Num(); ++i) { Cuales.Add(i); } }
		else if (Resto.IsNumeric()) { Cuales.Add(FCString::Atoi(*Resto)); }
		else if (Resto != TEXT("off") && !Resto.IsEmpty())
		{
			const FString Q = UCorpusDatos::Plano(Resto);
			for (int32 i = 0; i < Rs.Num() && Cuales.Num() == 0; ++i) { if (UCorpusDatos::Plano(Rs[i].Es).Contains(Q) || UCorpusDatos::Plano(Rs[i].En).Contains(Q)) { Cuales.Add(i); } }
		}
		VerRelieves(Cuales, Cuales.Num() == 1);
		return true;
	}
	return false;
}

void SCorpusInterfaz::RehacerFicha()
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!D || !C || !CajaFicha.IsValid()) { return; }
	// abrir una ficha pliega el panel izquierdo (y cerrarla lo devuelve si lo plegó ella); la cámara sabe enseguida qué zona
	// queda libre, antes de que EncuadrarSeleccion (buscador, doble clic) calcule el encuadre
	PlegadoAutomatico();
	ActualizarZonaLibre();
	const FString Id = C->Seleccionada();
	const FCorpusPieza* P = D->Pieza(Id);
	// las marcas de relieves son del hueso seleccionado: al cambiar de pieza se quitan (y el fantasma que encendieron).
	// Antes de vaciar la ficha: apagar el fantasma vuelve a llamar aquí.
	if (Id != RelHueso)
	{
		RelHueso = Id; RelVistos.Reset();
		if (bFantasmaPorRelieves) { bFantasmaPorRelieves = false; C->Fantasma(false); }
	}
	ActualizarMarcas();
	// sin pieza la ficha se va con su fundido: el contenido se queda hasta que el panel desaparece (antes se vaciaba primero)
	if (!P) { EnlacesFicha.Reset(); EnlacesGrupos.Reset(); return; }
	// otra pieza con la ficha a la vista: fundido cruzado de 120 ms; la misma pieza (mapa, relieves, «Ver los N»): al momento
	const bool bOtra = Id != FichaPintada;
	NuevoContenido(FundFicha, CajaFicha, bOtra && !FichaPintada.IsEmpty() && Anim[P_FICHA].V > 0.5f);
	if (bOtra) { EnlacesAbiertos.Reset(); }
	FichaPintada = Id;
	TWeakObjectPtr<ACorpusCuerpo> WC(C);
	TWeakObjectPtr<ACorpusJugador> WJ(Jugador);

	CajaFicha->AddSlot().AutoHeight()[ Txt(D->NombrePieza(Id), T_TITULO, C_TINTA, EPeso::Negrita) ];
	if (!P->La.IsEmpty()) { CajaFicha->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ Txt(P->La, T_NOTA, C_GRIS) ]; }
	FString Sub = D->NombreCapa(P->Sistema);
	if (!P->Lado.IsEmpty()) { Sub += TEXT(" · ") + D->NombreLado(P->Lado); }
	if (!P->Rol.IsEmpty()) { Sub += TEXT(" · ") + D->T(UCorpusDatos::EsOrigen(*P) ? TEXT("Origen") : TEXT("Inserción")); }   // áreas de la capa «insercion»
	CajaFicha->AddSlot().AutoHeight().Padding(0, E_2, 0, E_3)[ Txt(Sub, T_SECUNDARIO, C_GRIS, EPeso::Media) ];

	// Encuadrar es la acción principal; aislar y ocultar están en la barra de disección (no se repiten aquí)
	TSharedRef<SWrapBox> Acciones = SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO))
		+ SWrapBox::Slot()[ Boton(D->T(TEXT("Encuadrar")), [WJ]() { if (WJ.IsValid()) { WJ->EncuadrarSeleccion(); } }, ECorpusBoton::Principal) ];
	// mapa de origen (rojo) e inserción (azul) del hueso o del músculo seleccionado
	const bool bMapa = C->EnMapaInserciones();
	if (bMapa || C->TieneInserciones(Id))
	{
		Acciones->AddSlot()[ BotonSel(D->T(TEXT("Orígenes e inserciones")), [WC]() { if (WC.IsValid()) { WC->MapaInserciones(!WC->EnMapaInserciones()); } }, bMapa) ];
	}
	CajaFicha->AddSlot().AutoHeight()[ Acciones ];
	if (bMapa)
	{
		// leyenda: qué músculos nacen (rojo) y cuáles terminan (azul) en las áreas encendidas
		TArray<FString> Nombres[2];
		for (const FString& A : C->AreasDelMapa()) { if (const FCorpusPieza* Pa = D->Pieza(A)) { Nombres[UCorpusDatos::EsOrigen(*Pa) ? 0 : 1].AddUnique(D->NombrePieza(A)); } }
		const TCHAR* Titulos[2] = { TEXT("Origen"), TEXT("Inserción") };
		const FLinearColor Colores[2] = { ACorpusCuerpo::ColorOrigen(), ACorpusCuerpo::ColorInsercion() };
		for (int32 k = 0; k < 2; ++k)
		{
			if (Nombres[k].Num() == 0) { continue; }
			Nombres[k].Sort();
			CajaFicha->AddSlot().AutoHeight().Padding(0, E_3, 0, E_1)
			[
				SNew(SHorizontalBox)
				+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, E_2, 0)[ SNew(SBox).WidthOverride(12.f).HeightOverride(12.f)[ SNew(SImage).Image(Punto()).ColorAndOpacity(Colores[k]) ] ]
				+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)[ Etiqueta(FString::Printf(TEXT("%s (%d)"), *D->T(Titulos[k]), Nombres[k].Num())) ]
			];
			CajaFicha->AddSlot().AutoHeight()[ Txt(FString::Join(Nombres[k], TEXT(" · ")), T_CUERPO, C_TINTA) ];
		}
	}

	// ── Bloques: Anatomía (rejilla rótulo / texto) · Función · Clínica (tarjeta con franja ámbar) ──
	// Los campos son los de info.json (contenido de la web, sin tocar); aquí solo se ordenan y agrupan. «tipo» no se pinta:
	// ya lo dice la miga (capa · lado). Una clave que no esté en ninguna lista va a Anatomía, después de las conocidas.
	bool bAlgo = true;    // hay algo encima (de entrada, las acciones): separador antes del bloque siguiente
	const auto Separar = [this, &bAlgo]() { if (bAlgo) { CajaFicha->AddSlot().AutoHeight().Padding(0, E_4)[ SeparadorH() ]; } bAlgo = true; };
	{
		// «clase» = tipo de los ligamentos (intracapsular, capsular…); «region» y «plano» salen de extras.json, como en la web
		static const TArray<FString> ORDEN_ANATOMIA = { TEXT("clase"), TEXT("origen"), TEXT("insercion"), TEXT("inervacion"), TEXT("irrigacion"), TEXT("articulacion"),
			TEXT("articula"), TEXT("une"), TEXT("destino"), TEXT("ramas"), TEXT("territorio"), TEXT("relaciones"), TEXT("referencias"), TEXT("region"), TEXT("plano") };
		static const TArray<FString> ORDEN_FUNCION = { TEXT("accion"), TEXT("funcion"), TEXT("biomecanica") };
		static const TArray<FString> ORDEN_CLINICA = { TEXT("clinica"), TEXT("prueba") };
		const TArray<FCorpusCampoFicha> Campos = D->FichaCampos(Id);
		const FCorpusCampoFicha* Desc = nullptr;
		TArray<const FCorpusCampoFicha*> Anat, Func, Clin;
		for (const FCorpusCampoFicha& Cp : Campos)
		{
			if (Cp.Clave == TEXT("tipo")) { continue; }
			if (Cp.Clave == TEXT("descripcion")) { Desc = &Cp; continue; }
			(ORDEN_FUNCION.Contains(Cp.Clave) ? Func : ORDEN_CLINICA.Contains(Cp.Clave) ? Clin : Anat).Add(&Cp);
		}
		const auto Ordenar = [](TArray<const FCorpusCampoFicha*>& L, const TArray<FString>& Orden)
		{
			L.StableSort([&Orden](const FCorpusCampoFicha& A, const FCorpusCampoFicha& B)
			{
				const int32 Ia = Orden.IndexOfByKey(A.Clave), Ib = Orden.IndexOfByKey(B.Clave);
				return (Ia == INDEX_NONE ? MAX_int32 : Ia) < (Ib == INDEX_NONE ? MAX_int32 : Ib);
			});
		};
		Ordenar(Anat, ORDEN_ANATOMIA); Ordenar(Func, ORDEN_FUNCION); Ordenar(Clin, ORDEN_CLINICA);
		const auto Titulo = [this](const FString& S) { CajaFicha->AddSlot().AutoHeight().Padding(0, 0, 0, E_2)[ Txt(S, T_SECCION, C_TINTA, EPeso::Media) ]; };
		// campo apilado (rótulo encima, texto debajo): para los rótulos largos de Función y Clínica
		const auto Apilado = [](const TSharedRef<SVerticalBox>& Caja, const FCorpusCampoFicha& Cp, bool bPrimero)
		{
			Caja->AddSlot().AutoHeight().Padding(0, bPrimero ? 0.f : E_3, 0, E_1)[ Etiqueta(Cp.Etiqueta) ];
			Caja->AddSlot().AutoHeight()[ Txt(Cp.Texto, T_NOTA, C_TINTA) ];
		};
		if (Desc || Anat.Num() > 0)
		{
			Separar();
			Titulo(D->T(TEXT("Anatomía")));
			if (Desc) { CajaFicha->AddSlot().AutoHeight().Padding(0, 0, 0, Anat.Num() > 0 ? E_3 : 0.f)[ Txt(Desc->Texto, T_NOTA, C_TINTA) ]; }
			for (int32 i = 0; i < Anat.Num(); ++i)
			{
				CajaFicha->AddSlot().AutoHeight().Padding(0, i == 0 ? 0.f : E_2, 0, 0)
				[
					SNew(SHorizontalBox)
					// el rótulo (9 pt) baja 2 px para quedar a la altura de la primera línea del texto (11 pt)
					+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Top).Padding(0, 2.f, E_3, 0)[ SNew(SBox).WidthOverride(ANCHO_ROTULO_FICHA)[ Etiqueta(Anat[i]->Etiqueta) ] ]
					+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Top)[ Txt(Anat[i]->Texto, T_NOTA, C_TINTA) ]
				];
			}
		}
		if (Func.Num() > 0)
		{
			Separar();
			// título propio del bloque: en alemán «Funktion» es el rótulo de la acción muscular (revisión del director clínico)
			const FString Fb = D->T(TEXT("Función (bloque)"));
			Titulo(Fb == TEXT("Función (bloque)") ? D->T(TEXT("Función")) : Fb);
			TSharedRef<SVerticalBox> Caja = SNew(SVerticalBox);
			for (int32 i = 0; i < Func.Num(); ++i) { Apilado(Caja, *Func[i], i == 0); }
			CajaFicha->AddSlot().AutoHeight()[ Caja ];
		}
		if (Clin.Num() > 0)
		{
			Separar();
			Titulo(D->T(TEXT("Clínica")));
			TSharedRef<SVerticalBox> Caja = SNew(SVerticalBox);
			for (int32 i = 0; i < Clin.Num(); ++i) { Apilado(Caja, *Clin[i], i == 0); }
			// tarjeta con franja ámbar de 3 px a la izquierda (separada de las esquinas redondeadas para que no asome)
			CajaFicha->AddSlot().AutoHeight()
			[
				SNew(SBorder).BorderImage(Tarjeta()).Padding(0)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().AutoWidth().Padding(0, E_3)[ SNew(SBox).WidthOverride(ANCHO_FRANJA)[ SNew(SImage).Image(Franja()) ] ]
					+ SHorizontalBox::Slot().FillWidth(1.f).Padding(E_3)[ Caja ]
				]
			];
		}
	}

	// relieves óseos (data/extras.json → lm): uno por botón; se marcan sobre el hueso con su nombre
	const TArray<FCorpusRelieve>& Rs = D->Relieves(Id);
	if (Rs.Num() > 0)
	{
		Separar();
		Seccion(CajaFicha, FString::Printf(TEXT("%s (%d)"), *D->T(TEXT("Accidentes óseos")), Rs.Num()), 0.f);
		TArray<int32> Todos; for (int32 i = 0; i < Rs.Num(); ++i) { Todos.Add(i); }
		CajaFicha->AddSlot().AutoHeight()
		[
			SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO))
			+ SWrapBox::Slot()[ BotonSel(D->T(TEXT("Mostrar todos")), [this, Todos]() { VerRelieves(Todos, false); }, RelVistos.Num() == Rs.Num()) ]
			+ SWrapBox::Slot()[ Boton(D->T(TEXT("Ocultar marcas")), [this]() { VerRelieves(TArray<int32>(), false); }) ]
		];
		TSharedRef<SWrapBox> Lista = SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO));
		for (int32 i = 0; i < Rs.Num(); ++i)
		{
			Lista->AddSlot()[ BotonSel(D->NombreRelieve(Rs[i]), [this, i]() { VerRelieves(TArray<int32>({ i }), true); }, RelVistos.Num() < Rs.Num() && RelVistos.Contains(i)) ];
		}
		CajaFicha->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Lista ];
	}

	// vínculo con Estudiar: las entradas del glosario, de patologías y de lecciones que nombran esta estructura, agrupadas por
	// tipo (en el orden de EnlacesDe), tres por tipo y «Ver los N» para desplegar el resto
	EnlacesFicha.Reset();
	EnlacesGrupos.Reset();
	if (!bVerEst && P->Sistema != TEXT("insercion"))
	{
		const TArray<FIntVector4>& Todas = EnlacesDe(P->En);
		if (Todas.Num() > 0)
		{
			const FCorpusEstudio& E = D->Estudio();
			Separar();
			Seccion(CajaFicha, FString::Printf(TEXT("%s (%d)"), *D->TE(TEXT("Estudiar")), Todas.Num()), 0.f);
			for (int32 k0 = 0; k0 < Todas.Num();)
			{
				const int32 Mod = Todas[k0].X;
				int32 k1 = k0;
				while (k1 < Todas.Num() && Todas[k1].X == Mod) { ++k1; }
				const int32 N = k1 - k0;
				if (!E.Modulos.IsValidIndex(Mod)) { k0 = k1; continue; }
				const FCorpusModuloEstudio& M = E.Modulos[Mod];
				const bool bAbierto = EnlacesAbiertos.Contains(Mod);
				EnlacesGrupos.Add(Mod);
				// cabecera del tipo: marcador (inicial del módulo), nombre y cuántas hay
				CajaFicha->AddSlot().AutoHeight().Padding(0, E_2, 0, E_1)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, E_2, 0)[ Marcador(M.N) ]
					+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)[ TxtLinea(M.N, T_CUERPO, C_TINTA, EPeso::Media) ]
					+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(E_2, 0, 0, 0)[ Txt(FString::FromInt(N), T_SECUNDARIO, C_GRIS) ]
				];
				const int32 Hasta = bAbierto ? k1 : FMath::Min(k1, k0 + ENLACES_POR_TIPO);
				for (int32 k = k0; k < Hasta; ++k)
				{
					const FIntVector4 En = Todas[k];
					if (!M.Grupos.IsValidIndex(En.Y) || !M.Grupos[En.Y].Items.IsValidIndex(En.Z)) { continue; }
					const FCorpusItemEstudio& It = M.Grupos[En.Y].Items[En.Z];
					EnlacesFicha.Add(En);
					TSharedRef<SVerticalBox> V = SNew(SVerticalBox) + SVerticalBox::Slot().AutoHeight()[ Txt(It.T, T_NOTA, C_TINTA) ];
					if (M.Grupos.Num() > 1) { V->AddSlot().AutoHeight()[ Txt(M.Grupos[En.Y].N, T_SECUNDARIO, C_GRIS) ]; }   // el módulo ya está en la cabecera
					CajaFicha->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ BotonFila(V, [this, En]() { AbrirEnlace(En); }) ];
				}
				if (N > ENLACES_POR_TIPO)
				{
					CajaFicha->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)
					[
						SNew(SHorizontalBox) + SHorizontalBox::Slot().AutoWidth()
						[
							Boton(bAbierto ? D->T(TEXT("Ver menos")) : Plantilla(D->T(TEXT("Ver los {0}")), N),
								[this, Mod]() { if (EnlacesAbiertos.Contains(Mod)) { EnlacesAbiertos.Remove(Mod); } else { EnlacesAbiertos.Add(Mod); } RehacerFicha(); })
						]
					];
				}
				k0 = k1;
			}
		}
	}
}

const TArray<FIntVector4>& SCorpusInterfaz::EnlacesDe(const FString& En)
{
	static const TArray<FIntVector4> Nada;
	UCorpusDatos* D = Datos();
	if (!D) { return Nada; }
	if (EnlacesIdioma != D->Idioma())
	{
		// índice nombre en inglés → entradas, una vez por idioma (la primera vez lee estudio_<idioma>.json)
		EnlacesIdioma = D->Idioma();
		Enlaces.Reset();
		const FCorpusEstudio& E = D->Estudio();
		for (const TCHAR* Mod : { TEXT("glosario"), TEXT("patologias"), TEXT("lecciones") })   // en este orden en la ficha
		{
			for (int32 m = 0; m < E.Modulos.Num(); ++m)
			{
				if (E.Modulos[m].Id != Mod) { continue; }
				for (int32 g = 0; g < E.Modulos[m].Grupos.Num(); ++g)
				{
					const TArray<FCorpusItemEstudio>& Its = E.Modulos[m].Grupos[g].Items;
					for (int32 i = 0; i < Its.Num(); ++i)
					{
						TSet<FString> Vistos;
						for (const FString& S : Its[i].Show) { if (!Vistos.Contains(S)) { Vistos.Add(S); Enlaces.FindOrAdd(S).Add(FIntVector4(m, g, i, 0)); } }
						for (int32 p = 0; p < Its[i].Pasos.Num(); ++p)
						{
							for (const FString& S : Its[i].Pasos[p].Show) { if (!Vistos.Contains(S)) { Vistos.Add(S); Enlaces.FindOrAdd(S).Add(FIntVector4(m, g, i, p)); } }
						}
					}
				}
			}
		}
	}
	const TArray<FIntVector4>* L = Enlaces.Find(En);
	return L ? *L : Nada;
}

void SCorpusInterfaz::AbrirEnlace(const FIntVector4& E)
{
	// abre Estudiar en esa entrada (y en el paso que nombra la estructura); el panel enseña después la entrada en el modelo
	EstMod = E.X; EstGrupo = E.Y; EstItem = E.Z; EstPaso = E.W;
	EstFiltro.Reset(); EstResp.Reset(); EstPregunta = 0;
	if (bVerEst) { RehacerEstudio(); EnsenarEstudio(); } else { AbrirEstudio(true); }
	if (RolloEst.IsValid()) { RolloEst->ScrollToStart(); }
}

void SCorpusInterfaz::ActualizarMarcas()
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!Marcas.IsValid()) { return; }
	Marcas->Puntos.Reset();
	if (!D || !C || bVerEst) { return; }
	const TArray<FCorpusRelieve>& Rs = D->Relieves(RelHueso);
	for (const int32 i : RelVistos) { if (Rs.IsValidIndex(i)) { Marcas->Puntos.Emplace(C->PuntoMundo(Rs[i].Pos), D->NombreRelieve(Rs[i])); } }
}

void SCorpusInterfaz::VerRelieves(const TArray<int32>& Cuales, bool bEnfocar)
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!D || !C) { return; }
	RelHueso = C->Seleccionada();
	RelVistos = Cuales;
	// como la web (rayos X al enseñar relieves): lo que tapa el hueso pasa a fantasma mientras haya marcas
	if (Cuales.Num() > 0 && !C->EnFantasma()) { bFantasmaPorRelieves = true; C->Fantasma(true); }
	else if (Cuales.Num() == 0 && bFantasmaPorRelieves) { bFantasmaPorRelieves = false; C->Fantasma(false); }
	const TArray<FCorpusRelieve>& Rs = D->Relieves(RelHueso);
	ACorpusCamara* Cam = Jugador.IsValid() ? Jugador->CamaraOrbital() : nullptr;
	if (bEnfocar && Cam && Cuales.Num() == 1 && Rs.IsValidIndex(Cuales[0]))
	{
		// la cámara se acerca al relieve (unos 9 cm alrededor)
		Cam->Encuadrar(FBox::BuildAABB(C->PuntoMundo(Rs[Cuales[0]].Pos), FVector(9.0)));
	}
	RehacerFicha();
}

void SCorpusInterfaz::QaBuscar(const FString& Texto)
{
	if (Buscador.IsValid()) { Buscador->SetText(FText::FromString(Texto)); }
	RehacerResultados(FText::FromString(Texto));
}

void SCorpusInterfaz::RehacerResultados(const FText& Texto)
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!D || !C || !CajaResultados.IsValid()) { return; }
	CajaResultados->ClearChildren();
	TWeakObjectPtr<ACorpusCuerpo> WC(C);
	TWeakObjectPtr<ACorpusJugador> WJ(Jugador);
	for (const FString& Id : D->Buscar(Texto.ToString(), 30))
	{
		const FCorpusPieza* P = D->Pieza(Id);
		if (!P || !C->CapaDisponible(P->Sistema)) { continue; }
		FString Nombre = D->NombrePieza(Id);
		if (!P->Lado.IsEmpty()) { Nombre += TEXT(" · ") + D->NombreLado(P->Lado); }
		const FString Sistema = P->Sistema;
		CajaResultados->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)
		[
			BotonFila(SNew(SVerticalBox)
				+ SVerticalBox::Slot().AutoHeight()[ Txt(Nombre, T_NOTA, C_TINTA) ]
				+ SVerticalBox::Slot().AutoHeight()[ Txt(D->NombreCapa(Sistema), T_SECUNDARIO, C_GRIS) ],
				[WC, WJ, Id, Sistema]()
				{
					if (WC.IsValid())
					{
						// como en la web: buscar enciende la capa de la estructura, la selecciona y la encuadra
						WC->MostrarCapa(Sistema, true);
						WC->Seleccionar(Id);
						if (WJ.IsValid()) { WJ->EncuadrarSeleccion(); }
					}
				})
		];
	}
}

// ───────── Panel de estudio ─────────

const FCorpusItemEstudio* SCorpusInterfaz::ItemEstudio() const
{
	UCorpusDatos* D = Datos();
	if (!D) { return nullptr; }
	const FCorpusEstudio& E = D->Estudio();
	if (!E.Modulos.IsValidIndex(EstMod) || !E.Modulos[EstMod].Grupos.IsValidIndex(EstGrupo)) { return nullptr; }
	const FCorpusGrupoEstudio& G = E.Modulos[EstMod].Grupos[EstGrupo];
	return G.Items.IsValidIndex(EstItem) ? &G.Items[EstItem] : nullptr;
}

void SCorpusInterfaz::AbrirEstudio(bool bSi)
{
	bVerEst = bSi;
	if (ACorpusCuerpo* C = Cuerpo())
	{
		if (bSi)
		{
			// Estudiar y Movimiento no van a la vez: el cuerpo vuelve al reposo
			if (bVerMov || C->HayPostura()) { C->PonerMarcha(-1, 0.f); C->PonerEjercicio(-1, 0, 0.f); C->QuitarPostura(); }
			bVerMov = false;
			C->Seleccionar(FString());
		}
		// Estudiar pliega el panel izquierdo (cerrarlo lo devuelve); la zona libre se actualiza antes de encuadrar
		PlegadoAutomatico();
		ActualizarZonaLibre();
		if (!bSi)
		{
			C->RestaurarEstado();
			// la cámara vuelve al cuerpo entero, de frente
			if (ACorpusCamara* Cam = Jugador.IsValid() ? Jugador->CamaraOrbital() : nullptr) { Cam->Vista(0); Cam->Encuadrar(C->Caja(FString())); }
		}
	}
	Reconstruir();
	if (bSi) { EnsenarEstudio(); }
}

void SCorpusInterfaz::EnsenarEstudio()
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	const FCorpusItemEstudio* It = ItemEstudio();
	if (!D || !C || !bVerEst) { return; }
	ACorpusCamara* Cam = Jugador.IsValid() ? Jugador->CamaraOrbital() : nullptr;
	// sin nada que enseñar (lista, o una pregunta de kinesiología sin estructuras): el cuerpo ya está restaurado, así que la
	// cámara vuelve al cuerpo entero. Antes se quedaba en el primer plano anterior y acababa dentro del cuerpo.
	const auto CuerpoEntero = [C, Cam]() { if (Cam) { Cam->Vista(0); Cam->Encuadrar(C->Caja(FString())); } };
	if (!It) { CuerpoEntero(); return; }
	const auto Encuadrar = [C, Cam](const TArray<FString>& Ids, int32 Vista)
	{
		if (!Cam) { return; }
		if (Vista >= 0) { Cam->Vista(Vista); }
		FBox B(ForceInit);
		for (const FString& Id : Ids) { const FBox Bi = C->Caja(Id); if (Bi.IsValid) { B += Bi; } }
		if (!B.IsValid) { B = C->Caja(FString()); }
		Cam->Encuadrar(B);
	};
	C->GuardarEstado();
	if (It->Pasos.IsValidIndex(EstPaso))
	{
		const FCorpusPasoEstudio& P = It->Pasos[EstPaso];
		if (!P.Ver.IsEmpty())
		{
			// recorrido: lo mismo que enseña la web en ese paso
			if (const FCorpusVistaPaso* V = D->VistaDePaso(P.Ver))
			{
				C->PonerVista(*V);
				if (Cam) { Cam->OrbitaWeb(V->Tgt, V->R, V->Th, V->Ph); }
			}
			return;
		}
		if (P.Show.Num() > 0)
		{
			const TArray<FString> Ids = C->IdsDeNombres(P.Show, It->Lado);
			if (Ids.Num() > 0) { C->Ensenar(Ids, It->Capas); Encuadrar(Ids, P.Vista); }
			return;
		}
	}
	if (It->Show.Num() > 0 || It->Capas.Num() > 0)
	{
		const TArray<FString> Ids = C->IdsDeNombres(It->Show, It->Lado);
		if (Ids.Num() > 0 || It->Show.Num() == 0) { C->Ensenar(Ids, It->Capas); Encuadrar(Ids, It->Vista); }
		else { CuerpoEntero(); }
	}
	else { CuerpoEntero(); }
}

void SCorpusInterfaz::RehacerEstudio()
{
	UCorpusDatos* D = Datos();
	ACorpusCuerpo* C = Cuerpo();
	if (!D || !C || !CajaEst.IsValid() || !CajaEstCab.IsValid()) { return; }
	// cerrado: el panel se va con su fundido y su contenido (antes se vaciaba primero y se iba un panel vacío)
	if (!bVerEst) { return; }
	// otra entrada, otro paso u otra pregunta con el panel a la vista: fundido cruzado de 120 ms; responder no cambia la clave
	const FString Clave = FString::Printf(TEXT("%d/%d/%d/%d/%d/%s"), EstMod, EstGrupo, EstItem, EstPaso, EstPregunta, *EstFiltro);
	NuevoContenido(FundEst, CajaEst, Clave != EstPintado && !EstPintado.IsEmpty() && Anim[P_EST].V > 0.5f);
	EstPintado = Clave;
	CajaEstCab->ClearChildren();
	const FCorpusEstudio& E = D->Estudio();
	if (E.Modulos.Num() == 0)
	{
		CajaEst->AddSlot().AutoHeight()[ Txt(D->T(TEXT("Faltan los datos de estudio: node tools/unreal/estudio.js")), T_NOTA, C_GRIS) ];
		return;
	}
	EstMod = FMath::Clamp(EstMod, 0, E.Modulos.Num() - 1);
	const FCorpusModuloEstudio& M = E.Modulos[EstMod];
	TWeakObjectPtr<ACorpusCuerpo> WC(C);

	// fila ancha con el texto a la izquierda (entradas de las listas)
	const auto Fila = [](const FString& Titulo, const FString& Sub, TFunction<void()> Accion) -> TSharedRef<SWidget>
	{
		TSharedRef<SVerticalBox> V = SNew(SVerticalBox) + SVerticalBox::Slot().AutoHeight()[ Txt(Titulo, T_NOTA, C_TINTA) ];
		if (!Sub.IsEmpty()) { V->AddSlot().AutoHeight()[ Txt(Sub, T_SECUNDARIO, C_GRIS) ]; }
		return BotonFila(V, MoveTemp(Accion));
	};
	const auto Ir = [this](int32 Grupo, int32 Item)
	{
		const bool bSalir = EstItem >= 0 && Item < 0;
		EstGrupo = Grupo; EstItem = Item; EstPaso = 0; EstResp.Reset(); EstPregunta = 0;
		if (bSalir)
		{
			if (ACorpusCuerpo* Cu = Cuerpo())
			{
				Cu->RestaurarEstado();
				if (ACorpusCamara* Cam = Jugador.IsValid() ? Jugador->CamaraOrbital() : nullptr) { Cam->Vista(0); Cam->Encuadrar(Cu->Caja(FString())); }
			}
		}
		RehacerEstudio();
		if (RolloEst.IsValid()) { RolloEst->ScrollToStart(); }
		EnsenarEstudio();
	};

	// ── cabecera: título, cerrar y módulos ──
	CajaEstCab->AddSlot().AutoHeight()
	[
		SNew(SHorizontalBox)
		+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)[ Txt(Mayus(D->TE(TEXT("Estudiar"))), T_SECCION, C_TINTA, EPeso::Negrita) ]
		+ SHorizontalBox::Slot().AutoWidth()[ Boton(D->TE(TEXT("Cerrar")), [this]() { AbrirEstudio(false); }) ]
	];
	TSharedRef<SWrapBox> Mods = SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO));
	for (int32 i = 0; i < E.Modulos.Num(); ++i)
	{
		Mods->AddSlot()[ BotonSel(E.Modulos[i].N, [this, i, Ir]() { EstMod = i; EstFiltro.Reset(); Ir(-1, -1); }, i == EstMod) ];
	}
	CajaEstCab->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Mods ];

	const FCorpusItemEstudio* It = ItemEstudio();
	if (!It)
	{
		// ── listas: buscador, grupos y entradas ──
		CajaEstCab->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)
		[
			SNew(SEditableTextBox).Style(&EstiloCampo()).HintText(FText::FromString(D->TE(TEXT("Buscar")))).Text(FText::FromString(EstFiltro))
			.OnTextCommitted_Lambda([this](const FText& T, ETextCommit::Type) { const FString S = T.ToString().TrimStartAndEnd(); if (S != EstFiltro) { EstFiltro = S; EstGrupo = -1; EstItem = -1; RehacerEstudio(); } })
		];
		if (EstFiltro.Len() >= 2)
		{
			const FString Q = UCorpusDatos::Plano(EstFiltro);
			int32 N = 0;
			for (int32 g = 0; g < M.Grupos.Num() && N < 80; ++g)
			{
				for (int32 i = 0; i < M.Grupos[g].Items.Num() && N < 80; ++i)
				{
					const FCorpusItemEstudio& X = M.Grupos[g].Items[i];
					if (!UCorpusDatos::Plano(X.T).Contains(Q) && !UCorpusDatos::Plano(X.Sub).Contains(Q)) { continue; }
					CajaEst->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ Fila(X.T, M.Grupos[g].N, [Ir, g, i]() { Ir(g, i); }) ];
					++N;
				}
			}
			if (N == 0) { CajaEst->AddSlot().AutoHeight().Padding(0, E_2)[ Txt(D->TE(TEXT("Nada")), T_NOTA, C_GRIS) ]; }
			return;
		}
		const bool bUnGrupo = M.Grupos.Num() == 1;
		if (!M.Grupos.IsValidIndex(EstGrupo) && !bUnGrupo)
		{
			for (int32 g = 0; g < M.Grupos.Num(); ++g)
			{
				CajaEst->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)
				[ Fila(M.Grupos[g].N, FString::Printf(TEXT("%d %s"), M.Grupos[g].Items.Num(), *D->TE(TEXT("Entradas"))), [Ir, g]() { Ir(g, -1); }) ];
			}
			if (M.Id == TEXT("patologias") && !E.Aviso.IsEmpty()) { CajaEst->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ Txt(E.Aviso, T_SECUNDARIO, C_GRIS) ]; }
			return;
		}
		const int32 g = bUnGrupo ? 0 : EstGrupo;
		if (!bUnGrupo)
		{
			CajaEst->AddSlot().AutoHeight()[ SNew(SHorizontalBox) + SHorizontalBox::Slot().AutoWidth()[ Boton(D->TE(TEXT("Volver")), [Ir]() { Ir(-1, -1); }) ] ];
			CajaEst->AddSlot().AutoHeight().Padding(0, E_2, 0, E_1)[ Txt(M.Grupos[g].N, T_SECCION, C_TINTA, EPeso::Media) ];
		}
		for (int32 i = 0; i < M.Grupos[g].Items.Num(); ++i)
		{
			const FCorpusItemEstudio& X = M.Grupos[g].Items[i];
			CajaEst->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ Fila(X.T, X.Sub, [Ir, g, i]() { Ir(g, i); }) ];
		}
		return;
	}

	// ── ficha de una entrada ──
	// una sola acción principal por panel: «Siguiente» si la entrada tiene pasos; si no, «Ver»
	const int32 gAct = EstGrupo;
	const bool bUnSolo = M.Grupos.Num() == 1;
	const bool bConPasos = It->Pasos.Num() > 1;
	CajaEst->AddSlot().AutoHeight()
	[
		SNew(SWrapBox).UseAllottedSize(true).InnerSlotPadding(FVector2D(HUECO, HUECO))
		+ SWrapBox::Slot()[ Boton(D->TE(TEXT("Volver")), [this, Ir, gAct, bUnSolo]() { Ir((EstFiltro.Len() >= 2 || bUnSolo) ? -1 : gAct, -1); }) ]
		// (con examen, la principal pasa a ser la del examen: «Siguiente», «Ver resultado» o «Repetir»)
		+ SWrapBox::Slot()[ Boton(D->TE(TEXT("Ver")), [this]() { EnsenarEstudio(); }, (bConPasos || It->Q.Num() > 0) ? ECorpusBoton::Normal : ECorpusBoton::Principal) ]
		+ SWrapBox::Slot()[ Boton(D->TE(TEXT("Todo")), [WC]() { if (WC.IsValid()) { WC->RestaurarEstado(); WC->MostrarTodo(); } }) ]
	];
	CajaEst->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ Txt(It->T, T_TITULO, C_TINTA, EPeso::Negrita) ];
	FString Sub = M.Grupos[EstGrupo].N;
	if (!It->Sub.IsEmpty()) { Sub += TEXT(" · ") + It->Sub; }
	CajaEst->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ Txt(Sub, T_SECUNDARIO, C_GRIS, EPeso::Media) ];

	// ilustración (patologías): imagen con licencia abierta y su atribución
	if (!It->Img.IsEmpty())
	{
		if (EstImg != It->Img || !EstTex.IsValid())
		{
			EstImg = It->Img;
			EstTex.Reset(FImageUtils::ImportFileAsTexture2D(FPaths::Combine(UCorpusDatos::CarpetaDatos(), TEXT("estudio_img"), It->Img)));
			EstPincel = MakeShared<FSlateBrush>();
			if (EstTex.IsValid())
			{
				EstPincel->SetResourceObject(EstTex.Get());
				EstPincel->ImageSize = FVector2D(EstTex->GetSizeX(), EstTex->GetSizeY());
			}
		}
		if (EstTex.IsValid() && EstPincel.IsValid())
		{
			const float Prop = (float)EstTex->GetSizeY() / FMath::Max(1, EstTex->GetSizeX());
			const float Alto = FMath::Min(448.f * Prop, 520.f);   // ancho útil del panel: 500 − 2 × 20 de relleno − la barra de desplazamiento
			CajaEst->AddSlot().AutoHeight().Padding(0, E_3, 0, 0).HAlign(HAlign_Left)
			[
				SNew(SBox).WidthOverride(Alto / FMath::Max(Prop, 0.01f)).HeightOverride(Alto)[ SNew(SImage).Image(EstPincel.Get()) ]
			];
			CajaEst->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ Txt(D->TE(TEXT("Imagen")) + TEXT(": ") + It->Cred, T_SECUNDARIO, C_GRIS) ];
		}
	}

	// pasos (lecciones y recorridos)
	if (It->Pasos.Num() > 0)
	{
		EstPaso = FMath::Clamp(EstPaso, 0, It->Pasos.Num() - 1);
		const FCorpusPasoEstudio& P = It->Pasos[EstPaso];
		const int32 NP = It->Pasos.Num();
		TSharedRef<SVerticalBox> Caja = SNew(SVerticalBox);
		Caja->AddSlot().AutoHeight()[ Etiqueta(FString::Printf(TEXT("%s %d / %d"), *D->TE(TEXT("Paso")), EstPaso + 1, NP)) ];
		Caja->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ Txt(P.T, T_SECCION, C_TINTA, EPeso::Media) ];
		Caja->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ Txt(P.X, T_NOTA, C_TINTA) ];
		const auto IrPaso = [this](int32 Paso) { EstPaso = Paso; RehacerEstudio(); EnsenarEstudio(); };
		TSharedRef<SHorizontalBox> Nav = SNew(SHorizontalBox);
		if (EstPaso > 0) { Nav->AddSlot().AutoWidth().Padding(0, 0, HUECO, 0)[ Boton(D->TE(TEXT("Anterior")), [IrPaso, this]() { IrPaso(EstPaso - 1); }) ]; }
		if (EstPaso < NP - 1) { Nav->AddSlot().AutoWidth()[ Boton(D->TE(TEXT("Siguiente")), [IrPaso, this]() { IrPaso(EstPaso + 1); }, ECorpusBoton::Principal) ]; }
		Caja->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ Nav ];
		CajaEst->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ SNew(SBorder).BorderImage(Tarjeta()).Padding(E_3)[ Caja ] ];
	}

	for (const TPair<FString, FString>& S : It->Secs)
	{
		Seccion(CajaEst, S.Key);
		CajaEst->AddSlot().AutoHeight()[ Txt(S.Value, T_NOTA, C_TINTA) ];
	}

	// ── examen: una pregunta cada vez ──
	// «Pregunta 2 de 5», barra de progreso, opciones con su letra; al responder, ✓ / ✗ delante del texto y borde verde o rojo
	// (EstiloRespuesta). La corrección no cambia: una respuesta por pregunta (EstResp), sin poder cambiarla hasta «Repetir».
	if (It->Q.Num() > 0)
	{
		const int32 NQ = It->Q.Num();
		const bool bVarias = NQ > 1;
		EstPregunta = FMath::Clamp(EstPregunta, 0, bVarias ? NQ : 0);   // NQ = resumen final
		int32 Aciertos = 0, Hechas = 0;
		for (int32 q = 0; q < NQ; ++q) { if (const int32* El = EstResp.Find(q)) { ++Hechas; if (*El == It->Q[q].A) { ++Aciertos; } } }
		const auto IrPregunta = [this](int32 q) { EstPregunta = q; RehacerEstudio(); };

		Seccion(CajaEst, D->TE(TEXT("Preguntas")), E_4);
		if (bVarias)
		{
			CajaEst->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)
			[ Txt(EstPregunta >= NQ ? D->T(TEXT("Resultado")) : Plantilla(D->T(TEXT("Pregunta {0} de {1}")), EstPregunta + 1, NQ), T_SECUNDARIO, C_GRIS, EPeso::Media) ];
			CajaEst->AddSlot().AutoHeight().Padding(0, E_2, 0, 0)[ BarraProgreso(EstPregunta >= NQ ? 1.f : (float)(EstPregunta + 1) / NQ) ];
		}

		if (EstPregunta < NQ)
		{
			const int32 q = EstPregunta;
			const FCorpusPregunta& Q = It->Q[q];
			const int32* Elegida = EstResp.Find(q);
			CajaEst->AddSlot().AutoHeight().Padding(0, E_3, 0, E_2)[ Txt(Q.P, T_SECCION, C_TINTA, EPeso::Media) ];
			for (int32 o = 0; o < Q.O.Num(); ++o)
			{
				// 0 sin corregir · 1 la correcta · 2 la elegida y equivocada; las demás quedan como estaban
				const int32 Resp = !Elegida ? 0 : o == Q.A ? 1 : o == *Elegida ? 2 : 0;
				const FLinearColor ColLetra = Resp == 1 ? C_BIEN : Resp == 2 ? C_MAL : C_TINTA;
				TSharedRef<SHorizontalBox> H = SNew(SHorizontalBox)
					// celda con la letra (A, B, C, D…)
					+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Top).Padding(0, 0, E_3, 0)
					[
						SNew(SBox).WidthOverride(LADO_LETRA).HeightOverride(LADO_LETRA)
						[
							SNew(SBorder).BorderImage(Celda()).Padding(0).HAlign(HAlign_Center).VAlign(VAlign_Center)
							[ SNew(STextBlock).Text(FText::FromString(FString::Chr(TCHAR('A' + FMath::Min(o, 25))))).Font(Letra(T_CUERPO, EPeso::Negrita)).ColorAndOpacity(FSlateColor(ColLetra)) ]
						]
					];
				if (Resp != 0)
				{
					H->AddSlot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, E_2, 0)[ SNew(SCorpusSigno).Bien(Resp == 1) ];
				}
				H->AddSlot().FillWidth(1.f).VAlign(VAlign_Center)[ Txt(Q.O[o], T_NOTA, C_TINTA) ];
				CajaEst->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)
				[
					BotonFila(H, [this, q, o]() { if (!EstResp.Contains(q)) { EstResp.Add(q, o); RehacerEstudio(); } },
						Resp == 0 ? nullptr : &EstiloRespuesta(Resp == 1))
				];
			}
			if (Elegida)
			{
				const bool bBien = *Elegida == Q.A;
				CajaEst->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)
				[
					SNew(SHorizontalBox)
					+ SHorizontalBox::Slot().AutoWidth().VAlign(VAlign_Center).Padding(0, 0, E_2, 0)[ SNew(SCorpusSigno).Bien(bBien) ]
					+ SHorizontalBox::Slot().FillWidth(1.f).VAlign(VAlign_Center)[ Txt(D->TE(bBien ? TEXT("Correcto") : TEXT("Incorrecto")), T_CUERPO, bBien ? C_BIEN : C_MAL, EPeso::Negrita) ]
				];
				if (!Q.X.IsEmpty()) { CajaEst->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ Txt(Q.X, T_NOTA, C_TINTA) ]; }
			}
			if (bVarias)
			{
				// una sola acción principal: «Siguiente» (o «Ver resultado» en la última) cuando la pregunta ya tiene respuesta
				TSharedRef<SHorizontalBox> Nav = SNew(SHorizontalBox);
				if (q > 0) { Nav->AddSlot().AutoWidth().Padding(0, 0, HUECO, 0)[ Boton(D->TE(TEXT("Anterior")), [IrPregunta, q]() { IrPregunta(q - 1); }) ]; }
				// (si la lección aún tiene pasos por delante, la principal sigue siendo su «Siguiente»)
				const bool bPasoPrincipal = bConPasos && EstPaso < It->Pasos.Num() - 1;
				const ECorpusBoton Papel = (Elegida && !bPasoPrincipal) ? ECorpusBoton::Principal : ECorpusBoton::Normal;
				Nav->AddSlot().AutoWidth()[ Boton(q < NQ - 1 ? D->TE(TEXT("Siguiente")) : D->T(TEXT("Ver resultado")), [IrPregunta, q]() { IrPregunta(q + 1); }, Papel) ];
				CajaEst->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ Nav ];
			}
		}
		else
		{
			// resumen final: «Aciertos x / N» y cada pregunta con su resultado (pulsarla vuelve a ella)
			TSharedRef<SVerticalBox> Res = SNew(SVerticalBox);
			Res->AddSlot().AutoHeight()[ Txt(FString::Printf(TEXT("%s %d / %d"), *D->TE(TEXT("Aciertos")), Aciertos, NQ), T_TITULO, C_TINTA, EPeso::Negrita) ];
			for (int32 q = 0; q < NQ; ++q)
			{
				const int32* El = EstResp.Find(q);
				TSharedRef<SHorizontalBox> H = SNew(SHorizontalBox);
				H->AddSlot().AutoWidth().VAlign(VAlign_Top).Padding(0, 2.f, E_2, 0)
				[
					SNew(SBox).WidthOverride(LADO_SIGNO).HeightOverride(LADO_SIGNO)
					[
						El ? StaticCastSharedRef<SWidget>(SNew(SCorpusSigno).Bien(*El == It->Q[q].A)) : StaticCastSharedRef<SWidget>(SNew(SSpacer))
					]
				];
				FString Linea = FString::Printf(TEXT("%d. %s"), q + 1, *It->Q[q].P);
				if (!El) { Linea += TEXT(" · ") + D->T(TEXT("Sin responder")); }
				H->AddSlot().FillWidth(1.f).VAlign(VAlign_Center)[ Txt(Linea, T_SECUNDARIO, El ? C_TINTA : C_GRIS) ];
				Res->AddSlot().AutoHeight().Padding(0, E_1, 0, 0)[ BotonFila(H, [IrPregunta, q]() { IrPregunta(q); }) ];
			}
			Res->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)
			[
				SNew(SHorizontalBox)
				+ SHorizontalBox::Slot().AutoWidth().Padding(0, 0, HUECO, 0)[ Boton(D->TE(TEXT("Anterior")), [IrPregunta, NQ]() { IrPregunta(NQ - 1); }) ]
				+ SHorizontalBox::Slot().AutoWidth()[ Boton(D->T(TEXT("Repetir")), [this]() { EstResp.Reset(); EstPregunta = 0; RehacerEstudio(); }, ECorpusBoton::Principal) ]
			];
			CajaEst->AddSlot().AutoHeight().Padding(0, E_3, 0, 0)[ SNew(SBorder).BorderImage(Tarjeta()).Padding(E_3)[ Res ] ];
		}
	}
	if (M.Id == TEXT("patologias") || M.Id == TEXT("casos") || M.Id == TEXT("protocolos")) { CajaEst->AddSlot().AutoHeight().Padding(0, E_4, 0, 0)[ Txt(E.Aviso, T_SECUNDARIO, C_GRIS) ]; }
}

void SCorpusInterfaz::QaEstudio(const FString& Args)
{
	UCorpusDatos* D = Datos();
	TArray<FString> A; Args.ParseIntoArrayWS(A);
	if (!D || A.Num() == 0) { AbrirEstudio(false); return; }
	// responder <pregunta> <opción> (las dos desde 0): como pulsar la opción; con una pregunta ya respondida, la respuesta se
	// cambia (solo en pruebas: en la interfaz hay que pulsar «Repetir»). Deja esa pregunta a la vista y el rollo abajo.
	if (A[0] == TEXT("responder"))
	{
		if (A.Num() > 2)
		{
			const int32 q = FMath::Max(0, FCString::Atoi(*A[1]));
			EstResp.Add(q, FCString::Atoi(*A[2]));   // Add sustituye la anterior si la había
			EstPregunta = q;
			RehacerEstudio();
			if (RolloEst.IsValid()) { RolloEst->ScrollToEnd(); }
		}
		return;
	}
	// examen <n|fin>: pregunta n de la entrada abierta (desde 1, como «Pregunta n de N») o el resumen final
	if (A[0] == TEXT("examen"))
	{
		const FCorpusItemEstudio* It = ItemEstudio();
		const int32 NQ = It ? It->Q.Num() : 0;
		EstPregunta = (A.Num() < 2 || A[1] == TEXT("fin")) ? NQ : FMath::Clamp(FCString::Atoi(*A[1]) - 1, 0, FMath::Max(NQ - 1, 0));
		RehacerEstudio();
		if (RolloEst.IsValid()) { RolloEst->ScrollToEnd(); }
		return;
	}
	if (A[0] == TEXT("bajar")) { if (RolloEst.IsValid()) { RolloEst->SetScrollOffset(A.Num() > 1 ? FCString::Atof(*A[1]) : 400.f); } return; }
	const FCorpusEstudio& E = D->Estudio();
	for (int32 i = 0; i < E.Modulos.Num(); ++i) { if (E.Modulos[i].Id == A[0]) { EstMod = i; } }
	EstFiltro.Reset(); EstGrupo = -1; EstItem = -1; EstPaso = 0; EstResp.Reset(); EstPregunta = 0;
	if (A.Num() > 2 && A[1] == TEXT("buscar")) { EstFiltro = A[2]; }
	else
	{
		if (A.Num() > 1) { EstGrupo = FCString::Atoi(*A[1]); }
		if (A.Num() > 2) { EstItem = FCString::Atoi(*A[2]); }
		if (A.Num() > 3) { EstPaso = FCString::Atoi(*A[3]); }
	}
	if (ACorpusCuerpo* C = Cuerpo()) { C->RestaurarEstado(); }
	if (!bVerEst) { AbrirEstudio(true); } else { RehacerEstudio(); EnsenarEstudio(); }
}