USE sistema_chamados;

CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    login VARCHAR(80) NOT NULL UNIQUE,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    tipo_usuario ENUM('funcionario', 'tecnico', 'administrador') NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categorias (
    id_categoria INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL UNIQUE,
    nome_categoria VARCHAR(80) NOT NULL,
    descricao VARCHAR(255)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS status_chamado (
    id_status INT AUTO_INCREMENT PRIMARY KEY,
    codigo VARCHAR(30) NOT NULL UNIQUE,
    nome_status VARCHAR(80) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tecnicos (
    id_tecnico INT AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT NOT NULL UNIQUE,
    especialidade VARCHAR(120),
    CONSTRAINT fk_tecnicos_usuarios
        FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS chamados (
    id_chamado INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    descricao TEXT NOT NULL,
    prioridade ENUM('baixa', 'media', 'alta') NOT NULL,
    data_abertura DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario INT NOT NULL,
    id_categoria INT NOT NULL,
    id_status INT NOT NULL,
    id_tecnico INT NULL,

    CONSTRAINT fk_chamados_usuarios
        FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario),

    CONSTRAINT fk_chamados_categorias
        FOREIGN KEY (id_categoria)
        REFERENCES categorias(id_categoria),

    CONSTRAINT fk_chamados_status
        FOREIGN KEY (id_status)
        REFERENCES status_chamado(id_status),

    -- O técnico é identificado pelo ID do seu usuário.
    CONSTRAINT fk_chamados_tecnico
        FOREIGN KEY (id_tecnico)
        REFERENCES usuarios(id_usuario)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS historico (
    id_historico INT AUTO_INCREMENT PRIMARY KEY,
    id_chamado INT NOT NULL,
    id_usuario INT NOT NULL,
    data_alteracao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observacao TEXT NOT NULL,

    CONSTRAINT fk_historico_chamados
        FOREIGN KEY (id_chamado)
        REFERENCES chamados(id_chamado),

    CONSTRAINT fk_historico_usuarios
        FOREIGN KEY (id_usuario)
        REFERENCES usuarios(id_usuario)
) ENGINE=InnoDB;

INSERT INTO categorias (codigo, nome_categoria, descricao)
VALUES
('hardware', 'Hardware', 'Problemas com equipamentos'),
('software', 'Software', 'Problemas com programas e sistemas'),
('rede', 'Rede', 'Problemas de conexão e rede'),
('outros', 'Outros', 'Outros tipos de solicitações')
ON DUPLICATE KEY UPDATE nome_categoria = VALUES(nome_categoria);

-- STATUS INICIAIS
INSERT INTO status_chamado (codigo, nome_status)
VALUES
('aberto', 'Aberto'),
('analise', 'Em análise'),
('atendimento', 'Em atendimento'),
('encerrado', 'Encerrado')
ON DUPLICATE KEY UPDATE nome_status = VALUES(nome_status);
