# Jabu Saúde

App Android pessoal para cuidar da saúde, com a gatinha Jabu como mascote.

- **Remédios:** registra cada dose e avisa quando a próxima está chegando (ex.: injeção a cada 3 meses).
- **Ciclo:** calendário da menstruação, sintomas, humor e previsão da próxima.
- **Perfil:** peso, altura e nascimento; calcula a meta diária de calorias (Mifflin-St Jeor, com mínimo seguro).
- **Comida:** diário por refeição, em gramas ou medidas caseiras, com a tabela TACO dentro do app.

Os registros ficam só no celular. Este repositório guarda apenas o código e o APK.

## Instalar
Baixe [atualizacao/jabu-saude.apk](https://github.com/gabriellesote/app-saude/raw/main/atualizacao/jabu-saude.apk) no celular e abra o arquivo.
Depois disso o próprio app avisa quando houver versão nova.

## Como as atualizações funcionam
O app lê `atualizacao/version.json`. Se `versionCode` for maior que o instalado, baixa o APK indicado e abre a tela de instalação do Android.
Todas as versões precisam ser assinadas com a mesma chave (guardada fora deste repositório).

## Gerar o APK
Ubuntu: `apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23` e depois `tools/build.sh`.

## Fontes de dados
- TACO, Tabela Brasileira de Composição de Alimentos, 4ª ed. (NEPA/UNICAMP, 2011).
- Medidas caseiras: IBGE, POF 2008-2009 (mapeamento do projeto taco-br-mcp).
- Fontes Inter e Fredoka (SIL Open Font License).
- Busca online opcional: Open Food Facts.

As calorias e metas são estimativas e não substituem orientação médica ou de nutricionista.
