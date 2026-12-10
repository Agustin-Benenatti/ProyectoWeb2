-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: hospital
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `hospital`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `hospital` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `hospital`;

--
-- Table structure for table `admision`
--

DROP TABLE IF EXISTS `admision`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admision` (
  `id_admision` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `id_tipo_admision` int NOT NULL,
  `fecha_admision` datetime NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_admision`),
  KEY `id_paciente` (`id_paciente`),
  KEY `id_tipo_admision` (`id_tipo_admision`),
  CONSTRAINT `admision_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE CASCADE,
  CONSTRAINT `admision_ibfk_2` FOREIGN KEY (`id_tipo_admision`) REFERENCES `tipo_admision` (`id_tipo_admision`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admision`
--

LOCK TABLES `admision` WRITE;
/*!40000 ALTER TABLE `admision` DISABLE KEYS */;
INSERT INTO `admision` VALUES (1,1,1,'2026-12-08 17:50:52',1),(2,2,2,'2026-12-09 17:50:52',1),(3,3,3,'2026-12-10 17:50:52',1),(4,4,1,'2026-12-03 17:50:52',1),(5,5,1,'2026-12-07 17:50:52',1),(6,6,2,'2026-12-10 17:50:52',1),(7,7,1,'2026-12-10 17:50:52',1);
/*!40000 ALTER TABLE `admision` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ala`
--

DROP TABLE IF EXISTS `ala`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ala` (
  `id_ala` int NOT NULL AUTO_INCREMENT,
  `nombre_ala` varchar(255) NOT NULL,
  PRIMARY KEY (`id_ala`),
  UNIQUE KEY `nombre_ala` (`nombre_ala`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ala`
--

LOCK TABLES `ala` WRITE;
/*!40000 ALTER TABLE `ala` DISABLE KEYS */;
INSERT INTO `ala` VALUES (1,'Cuidados Intermedios'),(2,'Rehabilitacion'),(3,'Terapia Intensiva'),(4,'Unidad de Emergencias');
/*!40000 ALTER TABLE `ala` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `alergia`
--

DROP TABLE IF EXISTS `alergia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `alergia` (
  `id_alergia` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `tipo` varchar(255) NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_alergia`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `alergia`
--

LOCK TABLES `alergia` WRITE;
/*!40000 ALTER TABLE `alergia` DISABLE KEYS */;
INSERT INTO `alergia` VALUES (1,'Penicilina','Medicamentosa',1),(2,'Amoxicilina','Medicamentosa',1),(3,'Cefalosporinas','Medicamentosa',1),(4,'Sulfonamidas','Medicamentosa',1),(5,'Aspirina / AINEs','Medicamentosa',1),(6,'Codeína','Medicamentosa',1),(7,'Morfina','Medicamentosa',1),(8,'Yodo / Contraste yodado','Medicamentosa',1),(9,'Anestésicos locales','Medicamentosa',1),(10,'Látex','Ambiental',1),(11,'Mariscos','Alimentaria',1),(12,'Frutos secos','Alimentaria',1),(13,'Lácteos','Alimentaria',1),(14,'Polen','Ambiental',1),(15,'Ácaros','Ambiental',1);
/*!40000 ALTER TABLE `alergia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `antecedente`
--

DROP TABLE IF EXISTS `antecedente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `antecedente` (
  `id_antecedente` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `tipo` varchar(255) NOT NULL,
  `descripcion` varchar(255) NOT NULL,
  `fecha` datetime DEFAULT NULL,
  `observaciones` text,
  `id_enfermero` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `fecha_registro` datetime NOT NULL,
  PRIMARY KEY (`id_antecedente`),
  KEY `id_paciente` (`id_paciente`),
  KEY `id_enfermero` (`id_enfermero`),
  CONSTRAINT `antecedente_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE CASCADE,
  CONSTRAINT `antecedente_ibfk_2` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL,
  CONSTRAINT `chk_antecedente_tipo` CHECK ((`tipo` in (_utf8mb4'Enfermedad',_utf8mb4'Cirugía',_utf8mb4'Otro')))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `antecedente`
--

LOCK TABLES `antecedente` WRITE;
/*!40000 ALTER TABLE `antecedente` DISABLE KEYS */;
INSERT INTO `antecedente` VALUES (1,1,'Enfermedad','Asma','2016-12-12 17:50:52','Controlada con inhalador.',1,1,'2026-12-09 17:50:52'),(2,1,'Cirugía','Apendicectomía','2021-06-19 17:50:52','Sin complicaciones.',1,1,'2026-12-09 17:50:52'),(3,2,'Enfermedad','Hipertensión arterial','2022-11-01 17:50:52','En tratamiento.',1,1,'2026-12-09 17:50:52'),(4,4,'Cirugía','Artroplastia de cadera','2025-11-05 17:50:52','Prótesis total.',1,1,'2026-12-08 17:50:52');
/*!40000 ALTER TABLE `antecedente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `antecedente_familiar`
--

DROP TABLE IF EXISTS `antecedente_familiar`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `antecedente_familiar` (
  `id_antecedente_familiar` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `familiar` varchar(255) NOT NULL,
  `enfermedad` varchar(255) NOT NULL,
  `observaciones` text,
  `id_enfermero` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `fecha_registro` datetime NOT NULL,
  PRIMARY KEY (`id_antecedente_familiar`),
  KEY `id_paciente` (`id_paciente`),
  KEY `id_enfermero` (`id_enfermero`),
  CONSTRAINT `antecedente_familiar_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE CASCADE,
  CONSTRAINT `antecedente_familiar_ibfk_2` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `antecedente_familiar`
--

LOCK TABLES `antecedente_familiar` WRITE;
/*!40000 ALTER TABLE `antecedente_familiar` DISABLE KEYS */;
INSERT INTO `antecedente_familiar` VALUES (1,1,'Madre','Hipertensión','Diagnosticada a los 60 años.',1,1,'2026-12-09 17:50:52'),(2,2,'Padre','Diabetes tipo 2','En tratamiento con insulina.',1,1,'2026-12-09 17:50:52'),(3,3,'Abuela','Diabetes tipo 2','Sin datos adicionales.',1,1,'2026-12-09 17:50:52');
/*!40000 ALTER TABLE `antecedente_familiar` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `asignacion_cama`
--

DROP TABLE IF EXISTS `asignacion_cama`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `asignacion_cama` (
  `id_asignacion` int NOT NULL AUTO_INCREMENT,
  `id_internacion` int NOT NULL,
  `id_cama` int NOT NULL,
  PRIMARY KEY (`id_asignacion`),
  KEY `id_internacion` (`id_internacion`),
  KEY `id_cama` (`id_cama`),
  CONSTRAINT `asignacion_cama_ibfk_1` FOREIGN KEY (`id_internacion`) REFERENCES `internacion` (`id_internacion`) ON DELETE CASCADE,
  CONSTRAINT `asignacion_cama_ibfk_2` FOREIGN KEY (`id_cama`) REFERENCES `cama` (`id_cama`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `asignacion_cama`
--

LOCK TABLES `asignacion_cama` WRITE;
/*!40000 ALTER TABLE `asignacion_cama` DISABLE KEYS */;
INSERT INTO `asignacion_cama` VALUES (1,1,1),(2,2,3),(3,3,7),(4,4,5),(5,5,9);
/*!40000 ALTER TABLE `asignacion_cama` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cama`
--

DROP TABLE IF EXISTS `cama`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cama` (
  `id_cama` int NOT NULL AUTO_INCREMENT,
  `id_habitacion` int NOT NULL,
  `numero_cama` int NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `higiene` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_cama`),
  UNIQUE KEY `cama_id_habitacion_numero_cama` (`id_habitacion`,`numero_cama`),
  CONSTRAINT `cama_ibfk_1` FOREIGN KEY (`id_habitacion`) REFERENCES `habitacion` (`id_habitacion`) ON DELETE RESTRICT,
  CONSTRAINT `chk_cama_numero` CHECK ((`numero_cama` in (1,2)))
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cama`
--

LOCK TABLES `cama` WRITE;
/*!40000 ALTER TABLE `cama` DISABLE KEYS */;
INSERT INTO `cama` VALUES (1,1,1,0,1),(2,1,2,1,1),(3,2,1,0,1),(4,2,2,1,1),(5,3,1,0,1),(6,3,2,1,1),(7,4,1,1,0),(8,4,2,1,1),(9,5,1,0,1),(10,5,2,1,1),(11,6,1,1,1),(12,7,1,1,1),(13,8,1,1,1),(14,9,1,1,1),(15,10,1,1,1),(16,11,1,1,1),(17,11,2,1,1),(18,12,1,1,1),(19,12,2,1,1),(20,13,1,1,1),(21,13,2,1,1),(22,14,1,1,1),(23,14,2,1,1),(24,15,1,1,1),(25,15,2,1,1),(26,16,1,1,1),(27,17,1,1,1),(28,18,1,1,1),(29,19,1,1,1),(30,20,1,1,1),(31,21,1,1,1),(32,21,2,1,1),(33,22,1,1,1),(34,22,2,1,1),(35,23,1,1,1),(36,23,2,1,1),(37,24,1,1,1),(38,24,2,1,1),(39,25,1,1,1),(40,25,2,1,1),(41,26,1,1,1),(42,27,1,1,1),(43,28,1,1,1),(44,29,1,1,1),(45,30,1,1,1),(46,31,1,1,1),(47,31,2,1,1),(48,32,1,1,1),(49,32,2,1,1),(50,33,1,1,1),(51,33,2,1,1),(52,34,1,1,1),(53,34,2,1,1),(54,35,1,1,1),(55,35,2,1,1),(56,36,1,1,1),(57,37,1,1,1),(58,38,1,1,1),(59,39,1,1,1),(60,40,1,1,1);
/*!40000 ALTER TABLE `cama` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contacto_emergencia`
--

DROP TABLE IF EXISTS `contacto_emergencia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `contacto_emergencia` (
  `id_contacto` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `nombre_contacto` varchar(255) NOT NULL,
  `telefono` varchar(255) NOT NULL,
  `relacion` varchar(255) NOT NULL,
  PRIMARY KEY (`id_contacto`),
  KEY `id_paciente` (`id_paciente`),
  CONSTRAINT `contacto_emergencia_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contacto_emergencia`
--

LOCK TABLES `contacto_emergencia` WRITE;
/*!40000 ALTER TABLE `contacto_emergencia` DISABLE KEYS */;
INSERT INTO `contacto_emergencia` VALUES (1,1,'Carlos Martínez','1144550001','Padre'),(2,2,'Laura Fernández','1133220002','Madre'),(3,3,'Roberto López','1177880003','Padre'),(4,4,'Ana González','1155660004','Esposa'),(5,5,'Diego Rojas','1166770005','Hermano'),(6,6,'Marta Pérez','1199880006','Madre');
/*!40000 ALTER TABLE `contacto_emergencia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cuidado_paciente`
--

DROP TABLE IF EXISTS `cuidado_paciente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cuidado_paciente` (
  `id_cuidado_paciente` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(255) NOT NULL,
  `fecha` datetime NOT NULL,
  PRIMARY KEY (`id_cuidado_paciente`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cuidado_paciente`
--

LOCK TABLES `cuidado_paciente` WRITE;
/*!40000 ALTER TABLE `cuidado_paciente` DISABLE KEYS */;
INSERT INTO `cuidado_paciente` VALUES (1,'Control de signos vitales','2026-12-10 17:50:52'),(2,'Administración de medicación','2026-12-10 17:50:52'),(3,'Higiene y confort del paciente','2026-12-10 17:50:52'),(4,'Curaciones y control de heridas','2026-12-10 17:50:52'),(5,'Oxigenoterapia','2026-12-10 17:50:52'),(6,'Control de glucemia','2026-12-10 17:50:52'),(7,'Movilización y cambios de posición','2026-12-10 17:50:52'),(8,'Control de ingesta y diuresis','2026-12-10 17:50:52');
/*!40000 ALTER TABLE `cuidado_paciente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `diagnostico`
--

DROP TABLE IF EXISTS `diagnostico`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `diagnostico` (
  `id_diagnostico` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(255) NOT NULL,
  PRIMARY KEY (`id_diagnostico`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `diagnostico`
--

LOCK TABLES `diagnostico` WRITE;
/*!40000 ALTER TABLE `diagnostico` DISABLE KEYS */;
INSERT INTO `diagnostico` VALUES (1,'Apendicitis aguda'),(2,'Neumonía'),(3,'COVID-19'),(4,'Fractura de fémur'),(5,'Mejoría clínica');
/*!40000 ALTER TABLE `diagnostico` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enfermero`
--

DROP TABLE IF EXISTS `enfermero`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `enfermero` (
  `id_enfermero` int NOT NULL AUTO_INCREMENT,
  `nro_matricula` int NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `apellido` varchar(255) NOT NULL,
  `documento` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `celular` varchar(255) NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_enfermero`),
  UNIQUE KEY `nro_matricula` (`nro_matricula`),
  UNIQUE KEY `documento` (`documento`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enfermero`
--

LOCK TABLES `enfermero` WRITE;
/*!40000 ALTER TABLE `enfermero` DISABLE KEYS */;
INSERT INTO `enfermero` VALUES (1,2001,'María','Gómez','30222333','enfermero@enfermero.com','3815552345',1),(2,2002,'Carlos','Díaz','31222334','carlos.diaz@hospital.com','3815552346',1);
/*!40000 ALTER TABLE `enfermero` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `especializacion`
--

DROP TABLE IF EXISTS `especializacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `especializacion` (
  `id_especializacion` int NOT NULL AUTO_INCREMENT,
  `nombre_especializacion` varchar(255) NOT NULL,
  PRIMARY KEY (`id_especializacion`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `especializacion`
--

LOCK TABLES `especializacion` WRITE;
/*!40000 ALTER TABLE `especializacion` DISABLE KEYS */;
INSERT INTO `especializacion` VALUES (1,'Clínica Médica'),(2,'Cardiología'),(3,'Pediatría'),(4,'Cirugía General'),(5,'Infectología');
/*!40000 ALTER TABLE `especializacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `estudio`
--

DROP TABLE IF EXISTS `estudio`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `estudio` (
  `id_estudio` int NOT NULL AUTO_INCREMENT,
  `id_internacion` int NOT NULL,
  `id_tipo_estudio` int NOT NULL,
  `id_medico` int NOT NULL,
  `descripcion` text NOT NULL,
  `resultado` text,
  `estado` varchar(255) NOT NULL DEFAULT 'solicitado',
  `fecha_solicitud` datetime NOT NULL,
  `fecha_resultado` datetime DEFAULT NULL,
  PRIMARY KEY (`id_estudio`),
  KEY `id_internacion` (`id_internacion`),
  KEY `id_tipo_estudio` (`id_tipo_estudio`),
  KEY `id_medico` (`id_medico`),
  CONSTRAINT `estudio_ibfk_1` FOREIGN KEY (`id_internacion`) REFERENCES `internacion` (`id_internacion`) ON DELETE CASCADE,
  CONSTRAINT `estudio_ibfk_2` FOREIGN KEY (`id_tipo_estudio`) REFERENCES `tipo_estudio` (`id_tipo_estudio`) ON DELETE RESTRICT,
  CONSTRAINT `estudio_ibfk_3` FOREIGN KEY (`id_medico`) REFERENCES `medico` (`id_medico`) ON DELETE RESTRICT,
  CONSTRAINT `chk_estudio_estado` CHECK ((`estado` in (_utf8mb4'solicitado',_utf8mb4'realizado',_utf8mb4'anulado')))
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `estudio`
--

LOCK TABLES `estudio` WRITE;
/*!40000 ALTER TABLE `estudio` DISABLE KEYS */;
INSERT INTO `estudio` VALUES (1,1,1,1,'Hemograma completo','Leucocitosis','realizado','2026-12-08 17:50:52','2026-12-08 17:50:52'),(2,2,2,1,'Radiografía de tórax',NULL,'solicitado','2026-12-09 17:50:52',NULL),(3,4,4,1,'Tomografía de tórax','Infiltrado bilateral','realizado','2026-12-07 17:50:52','2026-12-08 17:50:52');
/*!40000 ALTER TABLE `estudio` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `evaluacion_enfermeria`
--

DROP TABLE IF EXISTS `evaluacion_enfermeria`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `evaluacion_enfermeria` (
  `id_evaluacion_enfermeria` int NOT NULL AUTO_INCREMENT,
  `id_enfermero` int NOT NULL,
  `id_internacion` int NOT NULL,
  `id_cuidado_paciente` int NOT NULL,
  `sintomas` varchar(255) NOT NULL,
  `presion_arterial` varchar(255) DEFAULT NULL,
  `frecuencia_cardiaca` int DEFAULT NULL,
  `frecuencia_respiratoria` int DEFAULT NULL,
  `temperatura` float DEFAULT NULL,
  `plan_cuidados` varchar(255) NOT NULL,
  `observaciones` varchar(255) NOT NULL,
  `estado` varchar(255) NOT NULL DEFAULT 'activa',
  `motivo_anulacion` varchar(255) DEFAULT NULL,
  `fecha_anulacion` datetime DEFAULT NULL,
  `fecha_actualizacion` datetime DEFAULT NULL,
  `fecha_evaluacion` datetime NOT NULL,
  PRIMARY KEY (`id_evaluacion_enfermeria`),
  KEY `id_enfermero` (`id_enfermero`),
  KEY `id_internacion` (`id_internacion`),
  KEY `id_cuidado_paciente` (`id_cuidado_paciente`),
  CONSTRAINT `evaluacion_enfermeria_ibfk_1` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE CASCADE,
  CONSTRAINT `evaluacion_enfermeria_ibfk_2` FOREIGN KEY (`id_internacion`) REFERENCES `internacion` (`id_internacion`) ON DELETE CASCADE,
  CONSTRAINT `evaluacion_enfermeria_ibfk_3` FOREIGN KEY (`id_cuidado_paciente`) REFERENCES `cuidado_paciente` (`id_cuidado_paciente`) ON DELETE RESTRICT,
  CONSTRAINT `chk_evaluacion_estado` CHECK ((`estado` in (_utf8mb4'activa',_utf8mb4'anulada'))),
  CONSTRAINT `chk_evaluacion_fc` CHECK (((`frecuencia_cardiaca` is null) or (`frecuencia_cardiaca` >= 0))),
  CONSTRAINT `chk_evaluacion_fr` CHECK (((`frecuencia_respiratoria` is null) or (`frecuencia_respiratoria` >= 0))),
  CONSTRAINT `chk_evaluacion_temp` CHECK (((`temperatura` is null) or ((`temperatura` > 0) and (`temperatura` <= 50))))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `evaluacion_enfermeria`
--

LOCK TABLES `evaluacion_enfermeria` WRITE;
/*!40000 ALTER TABLE `evaluacion_enfermeria` DISABLE KEYS */;
INSERT INTO `evaluacion_enfermeria` VALUES (1,1,1,1,'Dolor abdominal y fiebre','120/80',88,18,38.2,'Control de signos vitales cada 4 horas','Paciente estable, dolor controlado.','activa',NULL,NULL,NULL,'2026-12-08 17:50:52'),(2,1,2,5,'Tos y dificultad respiratoria','130/85',92,24,37.8,'Oxigenoterapia y control de saturación','Requiere oxígeno suplementario.','activa',NULL,NULL,NULL,'2026-12-09 17:50:52'),(3,1,4,1,'Fiebre y malestar general','118/76',84,20,38.5,'Hidratación y control de signos vitales','Paciente con COVID-19.','activa',NULL,NULL,NULL,'2026-12-07 17:50:52'),(4,2,4,2,'Mejoría de la fiebre','120/80',80,18,37.1,'Continuar hidratación y control','Evolución favorable.','activa',NULL,NULL,NULL,'2026-12-09 17:50:52'),(5,1,5,4,'Dolor postoperatorio','125/82',86,18,36.9,'Curaciones y analgesia','Pendiente de evaluación médica.','activa',NULL,NULL,NULL,'2026-12-10 17:50:52');
/*!40000 ALTER TABLE `evaluacion_enfermeria` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `habitacion`
--

DROP TABLE IF EXISTS `habitacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `habitacion` (
  `id_habitacion` int NOT NULL AUTO_INCREMENT,
  `id_ala` int NOT NULL,
  `nro_habitacion` int NOT NULL,
  `estado` tinyint(1) NOT NULL,
  PRIMARY KEY (`id_habitacion`),
  UNIQUE KEY `habitacion_id_ala_nro_habitacion` (`id_ala`,`nro_habitacion`),
  CONSTRAINT `habitacion_ibfk_1` FOREIGN KEY (`id_ala`) REFERENCES `ala` (`id_ala`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `habitacion`
--

LOCK TABLES `habitacion` WRITE;
/*!40000 ALTER TABLE `habitacion` DISABLE KEYS */;
INSERT INTO `habitacion` VALUES (1,1,101,1),(2,1,102,1),(3,1,103,1),(4,1,104,1),(5,1,105,1),(6,1,106,1),(7,1,107,1),(8,1,108,1),(9,1,109,1),(10,1,110,1),(11,2,201,1),(12,2,202,1),(13,2,203,1),(14,2,204,1),(15,2,205,1),(16,2,206,1),(17,2,207,1),(18,2,208,1),(19,2,209,1),(20,2,210,1),(21,3,301,1),(22,3,302,1),(23,3,303,1),(24,3,304,1),(25,3,305,1),(26,3,306,1),(27,3,307,1),(28,3,308,1),(29,3,309,1),(30,3,310,1),(31,4,401,1),(32,4,402,1),(33,4,403,1),(34,4,404,1),(35,4,405,1),(36,4,406,1),(37,4,407,1),(38,4,408,1),(39,4,409,1),(40,4,410,1);
/*!40000 ALTER TABLE `habitacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `historial_medico`
--

DROP TABLE IF EXISTS `historial_medico`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `historial_medico` (
  `id_historialMedico` int NOT NULL AUTO_INCREMENT,
  `id_medico` int NOT NULL,
  `id_paciente` int NOT NULL,
  PRIMARY KEY (`id_historialMedico`),
  KEY `id_medico` (`id_medico`),
  KEY `id_paciente` (`id_paciente`),
  CONSTRAINT `historial_medico_ibfk_1` FOREIGN KEY (`id_medico`) REFERENCES `medico` (`id_medico`) ON DELETE CASCADE,
  CONSTRAINT `historial_medico_ibfk_2` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `historial_medico`
--

LOCK TABLES `historial_medico` WRITE;
/*!40000 ALTER TABLE `historial_medico` DISABLE KEYS */;
INSERT INTO `historial_medico` VALUES (1,1,1),(2,1,2),(3,1,5),(4,3,4);
/*!40000 ALTER TABLE `historial_medico` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `indicacion_enfermeria`
--

DROP TABLE IF EXISTS `indicacion_enfermeria`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `indicacion_enfermeria` (
  `id_indicacion` int NOT NULL AUTO_INCREMENT,
  `id_internacion` int NOT NULL,
  `id_parte_medico` int NOT NULL,
  `descripcion` text NOT NULL,
  `estado` varchar(255) NOT NULL DEFAULT 'pendiente',
  `fecha_indicacion` datetime NOT NULL,
  `fecha_realizacion` datetime DEFAULT NULL,
  `id_enfermero` int DEFAULT NULL,
  PRIMARY KEY (`id_indicacion`),
  KEY `id_internacion` (`id_internacion`),
  KEY `id_parte_medico` (`id_parte_medico`),
  KEY `id_enfermero` (`id_enfermero`),
  CONSTRAINT `indicacion_enfermeria_ibfk_1` FOREIGN KEY (`id_internacion`) REFERENCES `internacion` (`id_internacion`) ON DELETE CASCADE,
  CONSTRAINT `indicacion_enfermeria_ibfk_2` FOREIGN KEY (`id_parte_medico`) REFERENCES `parte_medico` (`id_parte_medico`) ON DELETE CASCADE,
  CONSTRAINT `indicacion_enfermeria_ibfk_3` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL,
  CONSTRAINT `chk_indicacion_estado` CHECK ((`estado` in (_utf8mb4'pendiente',_utf8mb4'realizada',_utf8mb4'anulada')))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `indicacion_enfermeria`
--

LOCK TABLES `indicacion_enfermeria` WRITE;
/*!40000 ALTER TABLE `indicacion_enfermeria` DISABLE KEYS */;
INSERT INTO `indicacion_enfermeria` VALUES (1,1,1,'Cirugía y antibióticos','realizada','2026-12-08 17:50:52','2026-12-08 17:50:52',1),(2,2,2,'Antibióticos y oxígeno','pendiente','2026-12-09 17:50:52',NULL,NULL),(3,3,3,'Analgesia y reposo','realizada','2026-12-04 17:50:52','2026-12-05 17:50:52',1),(4,4,4,'Hidratación y control de signos vitales','realizada','2026-12-07 17:50:52','2026-12-07 17:50:52',1),(5,4,5,'Alta progresiva y control ambulatorio','pendiente','2026-12-09 17:50:52',NULL,NULL);
/*!40000 ALTER TABLE `indicacion_enfermeria` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `internacion`
--

DROP TABLE IF EXISTS `internacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `internacion` (
  `id_internacion` int NOT NULL AUTO_INCREMENT,
  `id_habitacion` int NOT NULL,
  `id_admision` int NOT NULL,
  `id_motivo_internacion` int NOT NULL,
  `fecha_ingreso` datetime NOT NULL,
  `fecha_salida` datetime DEFAULT NULL,
  `indicaciones_alta` text,
  `receta_alta` text,
  `seguimiento_alta` text,
  `motivo_cancelacion` varchar(255) DEFAULT NULL,
  `estado` tinyint(1) NOT NULL,
  PRIMARY KEY (`id_internacion`),
  KEY `id_habitacion` (`id_habitacion`),
  KEY `id_admision` (`id_admision`),
  KEY `id_motivo_internacion` (`id_motivo_internacion`),
  CONSTRAINT `internacion_ibfk_1` FOREIGN KEY (`id_habitacion`) REFERENCES `habitacion` (`id_habitacion`) ON DELETE RESTRICT,
  CONSTRAINT `internacion_ibfk_2` FOREIGN KEY (`id_admision`) REFERENCES `admision` (`id_admision`) ON DELETE CASCADE,
  CONSTRAINT `internacion_ibfk_3` FOREIGN KEY (`id_motivo_internacion`) REFERENCES `motivo_internacion` (`id_motivo_internacion`) ON DELETE RESTRICT,
  CONSTRAINT `chk_internacion_fechas` CHECK (((`fecha_salida` is null) or (`fecha_salida` >= `fecha_ingreso`)))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `internacion`
--

LOCK TABLES `internacion` WRITE;
/*!40000 ALTER TABLE `internacion` DISABLE KEYS */;
INSERT INTO `internacion` VALUES (1,1,1,4,'2026-12-08 17:50:52',NULL,NULL,NULL,NULL,NULL,1),(2,2,2,2,'2026-12-09 17:50:52',NULL,NULL,NULL,NULL,NULL,1),(3,4,4,5,'2026-12-03 17:50:52','2026-12-09 17:50:52','Reposo relativo y control de herida quirúrgica.','Analgésicos cada 8 horas por 5 días.','Control por consultorio en 7 días.',NULL,0),(4,3,5,9,'2026-12-07 17:50:52',NULL,NULL,NULL,NULL,NULL,1),(5,5,6,1,'2026-12-10 17:50:52',NULL,NULL,NULL,NULL,NULL,1);
/*!40000 ALTER TABLE `internacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medicamento_paciente`
--

DROP TABLE IF EXISTS `medicamento_paciente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medicamento_paciente` (
  `id_medicamento_paciente` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `dosis` varchar(255) DEFAULT NULL,
  `frecuencia` varchar(255) DEFAULT NULL,
  `fecha_inicio` datetime DEFAULT NULL,
  `fecha_fin` datetime DEFAULT NULL,
  `id_enfermero` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `fecha_registro` datetime NOT NULL,
  PRIMARY KEY (`id_medicamento_paciente`),
  KEY `id_paciente` (`id_paciente`),
  KEY `id_enfermero` (`id_enfermero`),
  CONSTRAINT `medicamento_paciente_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE CASCADE,
  CONSTRAINT `medicamento_paciente_ibfk_2` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medicamento_paciente`
--

LOCK TABLES `medicamento_paciente` WRITE;
/*!40000 ALTER TABLE `medicamento_paciente` DISABLE KEYS */;
INSERT INTO `medicamento_paciente` VALUES (1,1,'Salbutamol','100 mcg','Según necesidad','2016-12-12 17:50:52',NULL,1,1,'2026-12-09 17:50:52'),(2,2,'Enalapril','10 mg','Cada 12 horas','2022-11-01 17:50:52',NULL,1,1,'2026-12-09 17:50:52');
/*!40000 ALTER TABLE `medicamento_paciente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medico`
--

DROP TABLE IF EXISTS `medico`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medico` (
  `id_medico` int NOT NULL AUTO_INCREMENT,
  `id_especializacion` int NOT NULL,
  `nro_matricula` int NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `apellido` varchar(255) NOT NULL,
  `documento` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `celular` varchar(255) NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_medico`),
  UNIQUE KEY `nro_matricula` (`nro_matricula`),
  UNIQUE KEY `documento` (`documento`),
  UNIQUE KEY `email` (`email`),
  KEY `id_especializacion` (`id_especializacion`),
  CONSTRAINT `medico_ibfk_1` FOREIGN KEY (`id_especializacion`) REFERENCES `especializacion` (`id_especializacion`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medico`
--

LOCK TABLES `medico` WRITE;
/*!40000 ALTER TABLE `medico` DISABLE KEYS */;
INSERT INTO `medico` VALUES (1,1,1001,'Juan','Pérez','20111222','medico@medico.com','3815551234',1),(2,2,1002,'Laura','Sánchez','27123456','laura.sanchez@hospital.com','3815551235',1),(3,4,1003,'Pablo','Ramírez','28123457','pablo.ramirez@hospital.com','3815551236',1);
/*!40000 ALTER TABLE `medico` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `motivo_internacion`
--

DROP TABLE IF EXISTS `motivo_internacion`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `motivo_internacion` (
  `id_motivo_internacion` int NOT NULL AUTO_INCREMENT,
  `nombre_motivo` varchar(255) NOT NULL,
  PRIMARY KEY (`id_motivo_internacion`)
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `motivo_internacion`
--

LOCK TABLES `motivo_internacion` WRITE;
/*!40000 ALTER TABLE `motivo_internacion` DISABLE KEYS */;
INSERT INTO `motivo_internacion` VALUES (1,'Cirugía'),(2,'Neumonía'),(3,'Infarto agudo de miocardio'),(4,'Apendicitis'),(5,'Fractura de fémur'),(6,'Accidente cerebrovascular'),(7,'Insuficiencia renal'),(8,'Diabetes descompensada'),(9,'COVID-19'),(10,'Asma severa'),(11,'Cirugía programada'),(12,'Hemorragia digestiva'),(13,'Infección urinaria'),(14,'Pancreatitis'),(15,'Embolia pulmonar'),(16,'Traumatismo craneoencefálico'),(17,'Hipertensión descompensada'),(18,'Reacción alérgica grave'),(19,'Deshidratación severa');
/*!40000 ALTER TABLE `motivo_internacion` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `obra_social`
--

DROP TABLE IF EXISTS `obra_social`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `obra_social` (
  `id_obra_social` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  PRIMARY KEY (`id_obra_social`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `obra_social`
--

LOCK TABLES `obra_social` WRITE;
/*!40000 ALTER TABLE `obra_social` DISABLE KEYS */;
INSERT INTO `obra_social` VALUES (1,'DOSEP'),(2,'OSDE'),(3,'PAMI'),(4,'DOSPU'),(5,'MEDIFE');
/*!40000 ALTER TABLE `obra_social` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `paciente`
--

DROP TABLE IF EXISTS `paciente`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paciente` (
  `id_paciente` int NOT NULL AUTO_INCREMENT,
  `id_obra_social` int DEFAULT NULL,
  `nombre` varchar(255) NOT NULL,
  `apellido` varchar(255) NOT NULL,
  `sexo` varchar(255) NOT NULL,
  `dni` varchar(255) NOT NULL,
  `peso` float DEFAULT NULL,
  `altura` float DEFAULT NULL,
  `fecha_nacimiento` date NOT NULL,
  `direccion` varchar(255) NOT NULL,
  `telefono` varchar(255) NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  `pacientenn` tinyint(1) NOT NULL DEFAULT '0',
  `alergias_verificadas` tinyint(1) NOT NULL DEFAULT '0',
  `fecha_verificacion_alergias` datetime DEFAULT NULL,
  `antecedentes_verificados` tinyint(1) NOT NULL DEFAULT '0',
  `fecha_verificacion_antecedentes` datetime DEFAULT NULL,
  PRIMARY KEY (`id_paciente`),
  UNIQUE KEY `dni` (`dni`),
  KEY `id_obra_social` (`id_obra_social`),
  CONSTRAINT `paciente_ibfk_1` FOREIGN KEY (`id_obra_social`) REFERENCES `obra_social` (`id_obra_social`) ON DELETE SET NULL,
  CONSTRAINT `chk_paciente_altura` CHECK (((`altura` is null) or (`altura` > 0))),
  CONSTRAINT `chk_paciente_peso` CHECK (((`peso` is null) or (`peso` > 0)))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paciente`
--

LOCK TABLES `paciente` WRITE;
/*!40000 ALTER TABLE `paciente` DISABLE KEYS */;
INSERT INTO `paciente` VALUES (1,1,'Sofía','Martínez','Femenino','11223344',60,165,'1992-08-15','Av. Illia 500','1144556677',1,0,1,'2026-12-09 17:50:52',1,'2026-12-09 17:50:52'),(2,2,'Lucas','Fernández','Masculino','22334455',75,178,'1988-03-10','Calle España 245','1133221100',1,0,1,'2026-12-09 17:50:52',1,'2026-12-09 17:50:52'),(3,3,'Valentina','López','Femenino','33445566',65,170,'1995-12-20','B° Jardín 123','1177889900',1,0,0,NULL,0,NULL),(4,4,'Martín','González','Masculino','44556677',85,180,'1975-07-04','Calle Mitre 456','1155667788',1,0,1,'2026-12-08 17:50:52',1,'2026-12-09 17:50:52'),(5,5,'Camila','Rojas','Femenino','55667788',55,160,'2000-01-30','Av. Perón 789','1166778899',1,0,1,'2026-12-09 17:50:52',1,'2026-12-09 17:50:52'),(6,NULL,'Ignacio','Pérez','Masculino','66778899',70,175,'1999-09-09','Mi casa','1199887766',1,0,0,NULL,0,NULL),(7,NULL,'NN','NN','Sin especificar','NN-DEMO-001',NULL,NULL,'2026-12-10','Desconocida','0000000000',1,1,0,NULL,0,NULL);
/*!40000 ALTER TABLE `paciente` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `paciente_alergia`
--

DROP TABLE IF EXISTS `paciente_alergia`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paciente_alergia` (
  `id_paciente_alergia` int NOT NULL AUTO_INCREMENT,
  `id_paciente` int NOT NULL,
  `id_alergia` int NOT NULL,
  `gravedad` varchar(255) DEFAULT NULL,
  `observaciones` text,
  `fecha_registro` datetime NOT NULL,
  `id_enfermero` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_paciente_alergia`),
  UNIQUE KEY `paciente_alergia_id_paciente_id_alergia` (`id_paciente`,`id_alergia`),
  KEY `id_alergia` (`id_alergia`),
  KEY `id_enfermero` (`id_enfermero`),
  CONSTRAINT `paciente_alergia_ibfk_1` FOREIGN KEY (`id_paciente`) REFERENCES `paciente` (`id_paciente`) ON DELETE CASCADE,
  CONSTRAINT `paciente_alergia_ibfk_2` FOREIGN KEY (`id_alergia`) REFERENCES `alergia` (`id_alergia`) ON DELETE RESTRICT,
  CONSTRAINT `paciente_alergia_ibfk_3` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `paciente_alergia`
--

LOCK TABLES `paciente_alergia` WRITE;
/*!40000 ALTER TABLE `paciente_alergia` DISABLE KEYS */;
INSERT INTO `paciente_alergia` VALUES (1,1,1,NULL,NULL,'2026-12-09 17:50:52',1,1),(2,1,10,NULL,NULL,'2026-12-09 17:50:52',1,1),(3,4,11,NULL,NULL,'2026-12-08 17:50:52',1,1);
/*!40000 ALTER TABLE `paciente_alergia` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `parte_medico`
--

DROP TABLE IF EXISTS `parte_medico`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `parte_medico` (
  `id_parte_medico` int NOT NULL AUTO_INCREMENT,
  `id_internacion` int NOT NULL,
  `id_medico` int NOT NULL,
  `id_diagnostico` int NOT NULL,
  `id_tratamiento` int NOT NULL,
  `fecha` datetime NOT NULL,
  `estado` varchar(255) NOT NULL DEFAULT 'activa',
  PRIMARY KEY (`id_parte_medico`),
  KEY `id_internacion` (`id_internacion`),
  KEY `id_medico` (`id_medico`),
  KEY `id_diagnostico` (`id_diagnostico`),
  KEY `id_tratamiento` (`id_tratamiento`),
  CONSTRAINT `parte_medico_ibfk_1` FOREIGN KEY (`id_internacion`) REFERENCES `internacion` (`id_internacion`) ON DELETE CASCADE,
  CONSTRAINT `parte_medico_ibfk_2` FOREIGN KEY (`id_medico`) REFERENCES `medico` (`id_medico`) ON DELETE RESTRICT,
  CONSTRAINT `parte_medico_ibfk_3` FOREIGN KEY (`id_diagnostico`) REFERENCES `diagnostico` (`id_diagnostico`) ON DELETE RESTRICT,
  CONSTRAINT `parte_medico_ibfk_4` FOREIGN KEY (`id_tratamiento`) REFERENCES `tratamiento` (`id_tratamiento`) ON DELETE RESTRICT,
  CONSTRAINT `chk_parte_estado` CHECK ((`estado` in (_utf8mb4'activa',_utf8mb4'anulada')))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parte_medico`
--

LOCK TABLES `parte_medico` WRITE;
/*!40000 ALTER TABLE `parte_medico` DISABLE KEYS */;
INSERT INTO `parte_medico` VALUES (1,1,1,1,1,'2026-12-08 17:50:52','activa'),(2,2,1,2,2,'2026-12-09 17:50:52','activa'),(3,3,3,4,4,'2026-12-04 17:50:52','activa'),(4,4,1,3,3,'2026-12-07 17:50:52','activa'),(5,4,1,5,5,'2026-12-09 17:50:52','activa');
/*!40000 ALTER TABLE `parte_medico` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `recepcionista`
--

DROP TABLE IF EXISTS `recepcionista`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `recepcionista` (
  `id_recepcionista` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `apellido` varchar(255) NOT NULL,
  `documento` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `celular` varchar(255) NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_recepcionista`),
  UNIQUE KEY `documento` (`documento`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `recepcionista`
--

LOCK TABLES `recepcionista` WRITE;
/*!40000 ALTER TABLE `recepcionista` DISABLE KEYS */;
INSERT INTO `recepcionista` VALUES (1,'Ana','Rodríguez','30111222','recep@recep.com','3815553456',1),(2,'Lucía','Fernández','30111223','lucia.fernandez@hospital.com','3815553457',1);
/*!40000 ALTER TABLE `recepcionista` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tipo_admision`
--

DROP TABLE IF EXISTS `tipo_admision`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tipo_admision` (
  `id_tipo_admision` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  PRIMARY KEY (`id_tipo_admision`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tipo_admision`
--

LOCK TABLES `tipo_admision` WRITE;
/*!40000 ALTER TABLE `tipo_admision` DISABLE KEYS */;
INSERT INTO `tipo_admision` VALUES (1,'Emergencia'),(2,'Urgencia'),(3,'Consulta programada'),(4,'Derivacion');
/*!40000 ALTER TABLE `tipo_admision` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tipo_estudio`
--

DROP TABLE IF EXISTS `tipo_estudio`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tipo_estudio` (
  `id_tipo_estudio` int NOT NULL AUTO_INCREMENT,
  `nombre` varchar(255) NOT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_tipo_estudio`),
  UNIQUE KEY `nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tipo_estudio`
--

LOCK TABLES `tipo_estudio` WRITE;
/*!40000 ALTER TABLE `tipo_estudio` DISABLE KEYS */;
INSERT INTO `tipo_estudio` VALUES (1,'Laboratorio',1),(2,'Radiografía',1),(3,'Resonancia magnética',1),(4,'Tomografía',1),(5,'Ecografía',1);
/*!40000 ALTER TABLE `tipo_estudio` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tratamiento`
--

DROP TABLE IF EXISTS `tratamiento`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tratamiento` (
  `id_tratamiento` int NOT NULL AUTO_INCREMENT,
  `descripcion` varchar(255) NOT NULL,
  PRIMARY KEY (`id_tratamiento`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tratamiento`
--

LOCK TABLES `tratamiento` WRITE;
/*!40000 ALTER TABLE `tratamiento` DISABLE KEYS */;
INSERT INTO `tratamiento` VALUES (1,'Cirugía y antibióticos'),(2,'Antibióticos y oxígeno'),(3,'Hidratación y control de signos vitales'),(4,'Analgesia y reposo'),(5,'Alta progresiva y control ambulatorio');
/*!40000 ALTER TABLE `tratamiento` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `usuario`
--

DROP TABLE IF EXISTS `usuario`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuario` (
  `id_usuario` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `rol` varchar(255) NOT NULL,
  `debe_cambiar_password` tinyint(1) NOT NULL DEFAULT '0',
  `id_medico` int DEFAULT NULL,
  `id_enfermero` int DEFAULT NULL,
  `id_recepcionista` int DEFAULT NULL,
  `estado` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id_usuario`),
  UNIQUE KEY `email` (`email`),
  KEY `id_medico` (`id_medico`),
  KEY `id_enfermero` (`id_enfermero`),
  KEY `id_recepcionista` (`id_recepcionista`),
  CONSTRAINT `usuario_ibfk_1` FOREIGN KEY (`id_medico`) REFERENCES `medico` (`id_medico`) ON DELETE SET NULL,
  CONSTRAINT `usuario_ibfk_2` FOREIGN KEY (`id_enfermero`) REFERENCES `enfermero` (`id_enfermero`) ON DELETE SET NULL,
  CONSTRAINT `usuario_ibfk_3` FOREIGN KEY (`id_recepcionista`) REFERENCES `recepcionista` (`id_recepcionista`) ON DELETE SET NULL,
  CONSTRAINT `chk_usuario_rol` CHECK ((`rol` in (_utf8mb4'admin',_utf8mb4'medico',_utf8mb4'enfermero',_utf8mb4'recepcionista')))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `usuario`
--

LOCK TABLES `usuario` WRITE;
/*!40000 ALTER TABLE `usuario` DISABLE KEYS */;
INSERT INTO `usuario` VALUES (1,'admin@admin.com','$2b$10$xam1UG0L9oQlbZMKZH29AeYkjwgnTfDzAouZg.k/ET4BvEDhTmdcW','admin',0,NULL,NULL,NULL,1),(2,'medico@medico.com','$2b$10$0nmEvHe7M63gOAFXwl1iI.c96eVgDOvkFqe0VBFdGM6G6lQs6qyLK','medico',0,1,NULL,NULL,1),(3,'enfermero@enfermero.com','$2b$10$Yqo4nV1WlHLcpEButipHKO.Iee5Glr6SrED0x9uDxLX7dXSOM8TIu','enfermero',0,NULL,1,NULL,1),(4,'recep@recep.com','$2b$10$vO4fg9qPH7h1ovXhFQEO1.Xq7WSzWGIfjIcAmY2Uq.U5Dmjwi3L8O','recepcionista',0,NULL,NULL,1,1);
/*!40000 ALTER TABLE `usuario` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-10 14:50:59
