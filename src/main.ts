import './style.css'
import html2pdf from 'html2pdf.js'
import { supabase } from './lib/supabase'
import { Html5QrcodeScanner, Html5QrcodeScanType } from 'html5-qrcode'

const ADMIN_PASSCODE = 'THUNDER2026' // Simplified for demo, can be env-loaded
const LOGO_PATH = './logo.png'

const app = document.querySelector<HTMLDivElement>('#app')!

// --- State & Router ---
function getParams() {
  const urlParams = new URLSearchParams(window.location.search)
  return {
    admin: urlParams.get('admin'),
    id: urlParams.get('id'),
    scanner: urlParams.get('scanner')
  }
}

function init() {
  const params = getParams()
  
  if (params.scanner) {
    if (localStorage.getItem('thunder_admin') === 'true') {
      renderScanner()
    } else {
      renderLogin()
    }
  } else if (params.admin) {
    if (localStorage.getItem('thunder_admin') === 'true') {
      renderAdmin(params)
    } else {
      renderLogin()
    }
  } else if (params.id) {
    renderInvitation(params.id)
  } else {
    renderHome()
  }
}

// --- Views ---

function renderHome() {
  app.innerHTML = `
    <div class="glass-panel admin-container">
      <img src="${LOGO_PATH}" class="logo-invitation" alt="Thunder Club">
      <h1>Bienvenido a Thunder Club</h1>
      <p>Por favor usa tu enlace de invitación personalizado para acceder a los detalles y descargar tu pase VIP.</p>
      <div style="margin-top: 2rem; display: flex; flex-direction: column; gap: 1rem; align-items: center;">
        <button class="btn" style="width: 100%;" onclick="window.location.search = '?admin=true'">Acceso Administrador</button>
        <button class="btn" style="width: 100%; background: transparent; border: 1px solid var(--accent-cyan); color: white;" onclick="window.location.search = '?scanner=true'">Escáner de Accesos</button>
      </div>
    </div>
  `
}

function renderLogin() {
  app.innerHTML = `
    <div class="glass-panel admin-container">
      <h1>Acceso Administrador</h1>
      <p>Ingresa tu código de seguridad para gestionar invitaciones.</p>
      <form id="login-form" style="margin-top: 2rem;">
        <div class="form-group">
          <label>Código de Seguridad</label>
          <input type="password" id="passcode" placeholder="••••••••" required>
        </div>
        <button type="submit" class="btn">Ingresar</button>
      </form>
    </div>
  `

  document.getElementById('login-form')?.addEventListener('submit', (e) => {
    e.preventDefault()
    const val = (document.getElementById('passcode') as HTMLInputElement).value
    if (val === ADMIN_PASSCODE) {
      localStorage.setItem('thunder_admin', 'true')
      window.location.reload()
    } else {
      alert('Código incorrecto')
    }
  })
}

function renderAdmin(params: any) {
  app.innerHTML = `
    <div class="glass-panel">
      <h1>Generador de Invitaciones</h1>
      <p>Genera entradas seguras para los invitados de Thunder Club.</p>
      
      <div id="gen-form" class="gen-form-grid">
        <div class="form-group">
          <label>Nombre Completo del Invitado</label>
          <input type="text" id="guest-name" placeholder="Ej. Juan Pérez">
        </div>
        <div class="form-group">
          <label>Nombre del Evento</label>
          <input type="text" id="event-name" value="${params.event || 'Entrada VIP Thunder Club'}">
        </div>
        <div class="form-group">
          <label>Fecha y Hora</label>
          <input type="text" id="event-date" value="${params.date || 'Sábado, 24 de Mayo - 10:00 PM'}">
        </div>
        <div class="form-group">
          <label>Ubicación</label>
          <input type="text" id="event-location" value="${params.location || 'Rooftop Secreto, Miami FL'}">
        </div>
        <div class="form-group" style="justify-content: flex-end;">
          <button class="btn" id="generate-btn">Generar Enlace</button>
        </div>
      </div>

      <div id="link-result" style="display: none;">
        <div class="generated-link" id="final-link"></div>
        <p style="font-size: 0.8rem; margin-top: 0.5rem; color: var(--accent-cyan);">Haz clic para copiar el enlace</p>
      </div>
      
      <div style="margin-top: 3rem; display: flex; flex-direction: column; gap: 1rem; align-items: center;">
        <button class="btn" style="width: 100%; max-width: 300px; background: transparent; border: 1px solid var(--accent-cyan); color: white;" onclick="window.location.search = '?scanner=true'">Abrir Escáner de Accesos</button>
        <button class="btn" style="width: 100%; max-width: 300px; background: transparent; border: 1px solid var(--glass-border); color: var(--text-secondary);" onclick="localStorage.removeItem('thunder_admin'); window.location.reload();">Cerrar Sesión</button>
      </div>
    </div>
  `

  const genBtn = document.getElementById('generate-btn')
  const guestInput = document.getElementById('guest-name') as HTMLInputElement
  const eventInput = document.getElementById('event-name') as HTMLInputElement
  const dateInput = document.getElementById('event-date') as HTMLInputElement
  const locationInput = document.getElementById('event-location') as HTMLInputElement
  const resultDiv = document.getElementById('link-result')!
  const finalLinkDiv = document.getElementById('final-link')!

  genBtn?.addEventListener('click', async () => {
    const name = guestInput.value.trim()
    const event = eventInput.value.trim()
    const date = dateInput.value.trim()
    const location = locationInput.value.trim()
    
    if (!name) return alert('Por favor ingresa el nombre del invitado')

    genBtn.innerText = 'Guardando en BD...'
    ;(genBtn as HTMLButtonElement).disabled = true

    const { data, error } = await supabase
      .from('invitations')
      .insert([{ guest_name: name, event_name: event, event_date: date, location: location }])
      .select()
      .single()

    genBtn.innerText = 'Generar Enlace'
    ;(genBtn as HTMLButtonElement).disabled = false

    if (error || !data) {
       console.error(error)
       return alert('Error guardando en Supabase. ¿Verificaste configurar la URL y la KEY en el archivo .env?')
    }

    const baseUrl = window.location.origin + window.location.pathname
    const link = `${baseUrl}?id=${data.id}`
    
    finalLinkDiv.innerText = link
    resultDiv.style.display = 'block'
  })

  finalLinkDiv.addEventListener('click', () => {
    navigator.clipboard.writeText(finalLinkDiv.innerText)
    alert('¡Enlace copiado al portapapeles!')
  })
}

function renderScanner() {
  app.innerHTML = `
    <div class="glass-panel" style="max-width: 600px; margin: 0 auto; text-align: center;">
      <h1>Escáner de Accesos</h1>
      <p style="margin-bottom: 2rem;">Apunta la cámara al código QR del invitado.</p>
      
      <div id="reader" style="width: 100%; border-radius: 12px; overflow: hidden; margin-bottom: 2rem; background: var(--bg-color);"></div>
      
      <div id="scan-result" style="display: none; padding: 2rem; border-radius: 12px; margin-bottom: 2rem; transition: all 0.3s;">
        <h2 id="result-title" style="margin-bottom: 1rem; color: white;"></h2>
        <p id="result-message" style="color: white; font-size: 1.1rem;"></p>
        <div id="result-details" style="margin-top: 1rem; text-align: left; background: rgba(0,0,0,0.2); padding: 1rem; border-radius: 8px; display: none;"></div>
        <button class="btn" id="next-scan-btn" style="margin-top: 2rem; width: 100%;">Escanear Siguiente Entrada</button>
      </div>

      <div style="display: flex; flex-direction: column; gap: 1rem; align-items: center;">
        <button class="btn" style="width: 100%; background: transparent; border: 1px solid var(--accent-cyan); color: white;" onclick="window.location.search = '?admin=true'">Volver a Generador</button>
        <button class="btn" style="width: 100%; background: transparent; border: 1px solid var(--glass-border); color: var(--text-secondary);" onclick="localStorage.removeItem('thunder_admin'); window.location.reload();">Cerrar Sesión</button>
      </div>
    </div>
  `

  const scanner = new Html5QrcodeScanner(
    "reader",
    { fps: 10, qrbox: { width: 250, height: 250 }, supportedScanTypes: [Html5QrcodeScanType.SCAN_TYPE_CAMERA] },
    /* verbose= */ false
  )

  let isProcessing = false

  async function onScanSuccess(decodedText: string) {
    if (isProcessing) return
    isProcessing = true
    scanner.pause(true)

    const resultDiv = document.getElementById('scan-result')!
    const resultTitle = document.getElementById('result-title')!
    const resultMessage = document.getElementById('result-message')!
    const resultDetails = document.getElementById('result-details')!
    const readerDiv = document.getElementById('reader')!

    readerDiv.style.display = 'none'
    resultDiv.style.display = 'block'
    resultDiv.style.background = 'var(--card-bg)'
    resultDiv.style.border = '1px solid var(--glass-border)'
    resultTitle.innerText = 'Verificando...'
    resultMessage.innerText = 'Consultando base de datos segura...'
    resultDetails.style.display = 'none'

    try {
      const { data, error } = await supabase
        .from('invitations')
        .select('*')
        .eq('id', decodedText)
        .maybeSingle()

      if (error || !data) {
        resultDiv.style.background = 'rgba(255, 50, 50, 0.2)'
        resultDiv.style.border = '1px solid rgba(255, 50, 50, 0.5)'
        resultTitle.innerText = 'Entrada Inválida'
        resultMessage.innerText = 'Este QR no corresponde a ninguna invitación generada.'
      } else {
        if (data.is_used) {
          resultDiv.style.background = 'rgba(255, 165, 0, 0.2)'
          resultDiv.style.border = '1px solid rgba(255, 165, 0, 0.5)'
          resultTitle.innerText = 'Entrada Ya Usada'
          resultMessage.innerText = 'Esta entrada ya fue escaneada y registrada previamente.'
          resultDetails.innerHTML = `
            <strong>Invitado:</strong> ${data.guest_name}<br>
            <strong>Evento:</strong> ${data.event_name}
          `
          resultDetails.style.display = 'block'
        } else {
          const { error: updateError } = await supabase
            .from('invitations')
            .update({ is_used: true })
            .eq('id', decodedText)

          if (updateError) {
             resultDiv.style.background = 'rgba(255, 50, 50, 0.2)'
             resultTitle.innerText = 'Error del Servidor'
             resultMessage.innerText = 'Error al actualizar el estado de la entrada.'
          } else {
             resultDiv.style.background = 'rgba(50, 255, 50, 0.2)'
             resultDiv.style.border = '1px solid rgba(50, 255, 50, 0.5)'
             resultTitle.innerText = '¡Acceso Concedido!'
             resultMessage.innerText = 'La entrada es válida y ha sido registrada.'
             resultDetails.innerHTML = `
              <strong>Invitado:</strong> ${data.guest_name}<br>
              <strong>Evento:</strong> ${data.event_name}<br>
              <strong style="color: var(--accent-cyan);">Pase VIP Confirmado</strong>
            `
            resultDetails.style.display = 'block'
          }
        }
      }
    } catch (err) {
      resultDiv.style.background = 'rgba(255, 50, 50, 0.2)'
      resultTitle.innerText = 'Error'
      resultMessage.innerText = 'Hubo un problema de conexión. Intenta de nuevo.'
    }
  }

  function onScanFailure() {
    // ignore
  }

  scanner.render(onScanSuccess, onScanFailure)

  document.getElementById('next-scan-btn')?.addEventListener('click', () => {
    document.getElementById('scan-result')!.style.display = 'none'
    document.getElementById('reader')!.style.display = 'block'
    scanner.resume()
    isProcessing = false
  })
}

async function renderInvitation(id: string) {
  app.innerHTML = `
    <div class="glass-panel invitation-container">
      <h2 style="color: white; margin-bottom: 20px;">Verificando Pase VIP...</h2>
      <p style="color: var(--accent-cyan);">Conectando a base de datos segura...</p>
    </div>
  `

  const { data, error } = await supabase
    .from('invitations')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) {
    app.innerHTML = `
      <div class="glass-panel invitation-container">
        <h2 style="color: white;">Acceso Denegado</h2>
        <p style="margin-top: 10px; color: #a0a0a0;">Esta invitación no existe, fue revocada o el enlace es inválido.</p>
        <button class="btn" style="margin-top: 2rem;" onclick="window.location.href='/'">Volver al Inicio</button>
      </div>
    `
    return
  }

  const guestName = data.guest_name
  const eventName = data.event_name
  const eventDate = data.event_date
  const eventLocation = data.location

  app.innerHTML = `
    <div class="glass-panel invitation-container">
      <img src="${LOGO_PATH}" class="logo-invitation" alt="Thunder Club">
      <p style="text-transform: uppercase; letter-spacing: 0.2em; font-size: 0.8rem; color: var(--accent-cyan);">Acceso Exclusivo</p>
      <h2 class="guest-name">${guestName}</h2>
      
      <div class="event-details">
        <div class="detail-item">
          <strong>EVENTO:</strong> <span>${eventName}</span>
        </div>
        <div class="detail-item">
          <strong>FECHA:</strong> <span>${eventDate}</span>
        </div>
        <div class="detail-item">
          <strong>UBICACIÓN:</strong> <span>${eventLocation}</span>
        </div>
      </div>

      <p style="margin-bottom: 2rem;">Por favor presenta este pase digital o el PDF descargado en la entrada. Tu código QR único está incluido en la descarga.</p>

      <button class="btn" id="download-btn">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Descargar Pase en PDF
      </button>

      <!-- Template used for PDF generation -->
      <div id="pdf-template">
        <div class="pdf-invitation">
          <div style="text-align: center; width: 100%;">
             <img src="${LOGO_PATH}" id="pdf-logo-img" style="width: 250px; display: block; margin: 0 auto 40px auto; filter: brightness(0) invert(1);">
             <div style="height: 2px; background: linear-gradient(90deg, transparent, #00f2ff, transparent); width: 100%; margin: 20px 0;"></div>
             <p style="color: #00f2ff; letter-spacing: 5px; font-weight: bold; margin-bottom: 20px;">INVITACIÓN OFICIAL</p>
             <h1 style="font-size: 60px; color: white; margin: 40px 0;">${guestName}</h1>
          </div>

          <div style="background: rgba(255,255,255,0.05); padding: 40px; border-radius: 20px; width: 100%; text-align: left; border: 1px solid rgba(255,255,255,0.1);">
            <p style="color: #a0a0a0; margin-bottom: 10px;">EVENTO</p>
            <p style="font-size: 24px; color: white; margin-bottom: 30px; font-weight: bold;">${eventName}</p>
            
            <p style="color: #a0a0a0; margin-bottom: 10px;">FECHA Y HORA</p>
            <p style="font-size: 24px; color: white; margin-bottom: 30px; font-weight: bold;">${eventDate}</p>

            <p style="color: #a0a0a0; margin-bottom: 10px;">UBICACIÓN</p>
            <p style="font-size: 24px; color: white; font-weight: bold;">${eventLocation}</p>
          </div>

          <div class="pdf-footer">
            <div style="text-align: center;">
              <p style="color: #a0a0a0; font-size: 14px; margin-bottom: 20px;">QR DE ACCESO ÚNICO</p>
              <div class="qr-placeholder">
                <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(id)}" style="width: 100%;">
              </div>
            </div>
          </div>

          <p style="font-size: 12px; color: #555; margin-top: 40px;">Intransferible. Válido solo con identificación. THUNDER CLUB &copy; 2026</p>
        </div>
      </div>
    </div>
  `

  document.getElementById('download-btn')?.addEventListener('click', async () => {
    const template = document.getElementById('pdf-template')
    if (!template) return;
    
    const btn = document.getElementById('download-btn') as HTMLButtonElement
    btn.disabled = true
    btn.innerHTML = 'Generando PDF...'

    // Create a solid loading cover to hide the element from the user during capture
    const cover = document.createElement('div')
    cover.style.position = 'fixed'
    cover.style.top = '0'
    cover.style.left = '0'
    cover.style.width = '100vw'
    cover.style.height = '100vh'
    cover.style.backgroundColor = '#050505' // match body background
    cover.style.zIndex = '99998'
    cover.style.display = 'flex'
    cover.style.alignItems = 'center'
    cover.style.justifyContent = 'center'
    cover.style.color = 'white'
    cover.style.flexDirection = 'column'
    cover.style.fontFamily = 'var(--font-main)'
    cover.innerHTML = `<h2 style="margin-bottom: 1rem;">Finalizando tu Pase VIP...</h2><p>Por favor espera un momento.</p>`
    document.body.appendChild(cover)
    
    // Create a pristine DOM node to pass to html2pdf, avoiding all internal app layout inheritance
    const printContainer = document.createElement('div');
    printContainer.style.position = 'absolute';
    printContainer.style.left = '0';
    printContainer.style.top = '0';
    printContainer.style.zIndex = '99997'; // Under cover
    printContainer.innerHTML = template.innerHTML;
    document.body.appendChild(printContainer);

    const targetElement = printContainer.firstElementChild as HTMLElement;

    // Convert logo to pure base64 white image explicitly because html2canvas ignores CSS filters
    const pdfLogo = printContainer.querySelector('#pdf-logo-img') as HTMLImageElement;
    if (pdfLogo) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            ctx.globalCompositeOperation = 'source-in';
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            pdfLogo.src = canvas.toDataURL('image/png');
            pdfLogo.style.filter = 'none'; // remove buggy css filter
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = window.location.origin + '/' + LOGO_PATH.replace('./', '');
      });
    }

    // Let the DOM update and layout properly calculate dimensions
    await new Promise(r => setTimeout(r, 200))

    const options: any = {
      margin: 0,
      filename: `ThunderClub_Invite_${guestName.replace(/\s+/g, '_')}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { 
        scale: 2, 
        useCORS: true, 
        letterRendering: true, 
        windowWidth: 800,
        scrollY: 0,
        scrollX: 0
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }

    try {
      await html2pdf().set(options).from(targetElement).save()
    } catch (err) {
      console.error(err)
      alert('Error al generar el PDF')
    } finally {
      if (document.body.contains(printContainer)) {
        document.body.removeChild(printContainer)
      }
      if (document.body.contains(cover)) {
        document.body.removeChild(cover)
      }

      btn.disabled = false
      btn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Descargar Pase en PDF
      `
    }
  })
}

init()
