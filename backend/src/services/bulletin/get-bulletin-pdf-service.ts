import PDFDocument from 'pdfkit'
import type { ThoughtPayload } from '../../schemas/session/add-turn-schema.ts'
import { getSessionService } from '../session/get-session-service.ts'

function formatThought(thought: ThoughtPayload): string {
  if (typeof thought === 'string') {
    return thought
  }

  return thought.map((item) => `[${item.agent}]: ${item.comment}`).join('\n')
}

export async function getBulletinPdfService(
  sessionId: string
): Promise<Buffer> {
  const session = await getSessionService(sessionId)

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' })
    const chunks: Buffer[] = []

    doc.on('data', (chunk: Buffer) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    doc
      .fontSize(18)
      .font('Helvetica-Bold')
      .text('Boletim Oculto — Simulador de Entrevista')
    doc.moveDown(0.5)
    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#444444')
      .text(`Sessão: ${session.sessionId}`)
      .text(`Vaga / Foco: ${session.role}`)
      .text(`Turnos registrados: ${session.currentTurn} de ${session.maxTurns}`)
      .text(
        `Status: ${session.status === 'COMPLETED' ? 'Encerrada' : 'Em andamento'}`
      )

    doc.moveDown(1)
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#CCCCCC').stroke()
    doc.moveDown(1)

    if (session.turns.length === 0) {
      doc
        .fontSize(12)
        .fillColor('#000000')
        .text('Nenhuma interação registrada nesta sessão.')
    }

    for (const turn of session.turns) {
      doc
        .fontSize(12)
        .font('Helvetica-Bold')
        .fillColor('#111111')
        .text(`Turno #${turn.turn} — Pergunta por: ${turn.askedBy}`)

      doc.moveDown(0.3)
      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .fillColor('#222222')
        .text('Pergunta:')
      doc.font('Helvetica').fillColor('#333333').text(turn.question)

      doc.moveDown(0.3)
      doc.font('Helvetica-Bold').fillColor('#222222').text('Resposta:')
      doc.font('Helvetica').fillColor('#333333').text(turn.answer)

      doc.moveDown(0.3)
      doc
        .font('Helvetica-Bold')
        .fillColor('#5B21B6')
        .text('Pensamento Oculto dos Agentes:')
      doc
        .font('Helvetica-Oblique')
        .fillColor('#3B0764')
        .text(formatThought(turn.thought))

      if (turn.finalVerdict) {
        doc.moveDown(0.3)
        doc.font('Helvetica-Bold').fillColor('#111111').text('Veredito Final:')
        doc.font('Helvetica').fillColor('#333333').text(turn.finalVerdict)
      }

      doc.moveDown(0.8)
      doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#EEEEEE').stroke()
      doc.moveDown(0.8)
    }

    doc.end()
  })
}
