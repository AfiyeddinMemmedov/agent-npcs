# agent-npcs — Agent kəndi

Claude Code üçün mod: sessiyanın agentlərini (subagent-ləri və əsas sessiyanı) söhbətin yanında canlı yenilənən paneldə orijinal piksel-art **NPC personajları** kimi göstərir.

A Claude Code mod that shows your session's agents (subagents and the main session) as live, original pixel-art NPCs in a pane beside the chat.

## Nə göstərir

- Hər agent öz rəngində, adı olan bir NPC-dir; əsas sessiya "Baş usta"dır.
- Vəziyyət animasiya və rənglə göstərilir:
  - **işləyir** — yaşıl, NPC tullanır, alət qığılcımı
  - **gözləyir** — sarı, "z z"
  - **bitib** — boz, ✓ bayrağı
  - **xəta** — qırmızı, titrəyir, "!"
- Söz buludunda hazırkı alət və onun məzmunu (məs. `Bash: npm test`), kartda tapşırıq və keçən vaxt.

Mənbə: `agent.spawn`, `turn.start` / `turn.complete`, `tool.call` hadisələri və `$.agent.list()`.

## Quraşdırma / Install

Terminal sessiyasının prompt-unda:

```
/plugin install agent-npcs --marketplace AfiyeddinMemmedov/agent-npcs
```

`Add marketplace?` sualına `y` yazın, sonra scope seçin (Enter — user).

Shell-dən:

```
claude plugin install agent-npcs --marketplace AfiyeddinMemmedov/agent-npcs
```

Claude desktop tətbiqində (`/plugin` işləmir): prompt qutusunun yanındakı **+** → **Plugins** → **Add marketplace** → `AfiyeddinMemmedov/agent-npcs` → **Add plugin**.

## İstifadə / Usage

- `/npc` — paneli aç (sessiya başlayanda özü açılır)
- `/npc off` — paneli bağla
- `/npc clear` — bitmiş NPC-ləri təmizlə (və ya paneldəki "Bitmişləri təmizlə" düyməsi)

Masaüstü tətbiqdə NPC-lər SVG piksel-art kimi, terminalda isə kiçik mətn personajları kimi çəkilir.

Qeyd: yalnız bu sessiyanın öz agentləri görünür; ayrı başladılmış digər sessiyalar mod API-sində görünmür.
